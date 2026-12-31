'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import type { useCreateEvent } from '@/hooks/useEvent';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { ERROR_CODES, getErrorCode, getFieldErrors } from '@/lib/api/errors';
import type { CoverageOptionResponseDto, PlanTierResponseDto } from '@/lib/api/types';
import {
    eventChanges,
    movedReception,
    savingAgainstSingles,
    settledMapsUrl,
    type TypedDetails,
    typedDetailsOf,
    typedDetailsOfEvent,
    withReceptionTitle,
    withTypedDetails,
} from '@/lib/createEventTrial';
import type { ReceptionMove } from '@/lib/createEventWizardDraft';
import { flowErrorCode, trackFlow } from '@/lib/flowTracking';
import { isStaleRevision, sameDocument } from '@/lib/invitation/drafts';
import type { PricedExtraId } from '@/lib/invitationExtras';
import { isUnpaid, loadPublishedTrial } from '@/lib/invitationTrial/publishedTrial';
import type { TrialDetails } from '@/lib/invitationTrial/types';
import { routes } from '@/lib/routes';
import {
    type CreateEventTrial,
    type CreateEventTrialView,
    type PublishedTrial,
    useCreateEventTrialContext,
} from '@/providers/createEvent/CreateEventTrialContext';

type Selection = {
    typed: TypedDetails;
    plan: PlanTierResponseDto;
    option: CoverageOptionResponseDto;
    // The extras ticked.
    extras: readonly PricedExtraId[];
    initialSessionTitle?: string;
};

type Input = {
    createEvent: ReturnType<typeof useCreateEvent>;
    startMove: ReceptionMove | null;
    onError: (message: string) => void;
    // The server refused a title, date or place.
    onDetailsRefused: () => void;
    onMapsUrl: (mapsUrl: string) => void;
    // The event is on another plan than the review: what it is really on.
    onOtherPlan: (published: PublishedTrial) => void;
};

const PUBLISHED_BEFORE: unknown[] = [ERROR_CODES.INVITATION_TRIAL_PLAN_CHOSEN, ERROR_CODES.INVITATION_TRIAL_PUBLISHED];

const ownDetails = ({ published, details }: CreateEventTrial) => (published ? typedDetailsOfEvent(published.event) : typedDetailsOf(details));

/**
 * What the create wizard does differently for a design made before there was an event. Its details are saved to the
 * invitation, Pay makes the event from it, and checkout opens only once the event is what the review says.
 */
export function useCreateEventTrial({ createEvent, startMove, onError, onDetailsRefused, onMapsUrl, onOtherPlan }: Input) {
    const trial = useCreateEventTrialContext();
    const router = useRouter();
    const toErrorMessage = useApiErrorMessage();
    const publishFailed = trial?.texts.publishFailed;
    const [isSavingDetails, setIsSavingDetails] = useState(false);
    const [receptionMove, setReceptionMove] = useState(startMove);

    // "You haven't been charged": the event or its last changes didn't go through.
    const failed = useCallback(
        (error: unknown) => {
            const isUnknown = getErrorCode(error) === ERROR_CODES.INTERNAL_ERROR;
            onError(isUnknown && publishFailed ? publishFailed : toErrorMessage(error, publishFailed));
            return null;
        },
        [onError, publishFailed, toErrorMessage],
    );
    const save = useCallback(
        async (now: CreateEventTrial, details: TrialDetails) => {
            const saved = sameDocument(details, now.details) ? await now.flush() : await now.saveDetails(details);
            if (saved) return true;
            const error = now.error();
            onError(error === 'newer' ? now.texts.newer : toErrorMessage(error));
            return false;
        },
        [onError, toErrorMessage],
    );

    // The details step's Continue. Once there is an event, Pay saves them on it.
    const saveDetails = useCallback(
        async (typed: TypedDetails): Promise<boolean> => {
            if (!trial) return true;
            onMapsUrl(settledMapsUrl(ownDetails(trial), typed));
            if (trial.published) return true;
            setIsSavingDetails(true);
            try {
                return await save(trial, withTypedDetails(trial.details, typed));
            } finally {
                setIsSavingDetails(false);
            }
        },
        [onMapsUrl, save, trial],
    );

    // The event made from the invitation: the same one however often it is asked for.
    const create = useCallback(
        async (now: CreateEventTrial, { typed, plan, option, extras, initialSessionTitle }: Selection): Promise<string | null> => {
            // Paid for, so guests find it.
            if (extras.includes('wishbook')) now.showGuestBook();
            const details = withReceptionTitle(withTypedDetails(now.details, typed), now.texts.reception);
            if (!(await save(now, details))) return null;
            try {
                const event = await createEvent.mutateAsync({
                    title: typed.title.trim(),
                    planTierCode: plan.code,
                    coverageOptionId: option.id,
                    eventType: now.eventType,
                    visibility: 'PRIVATE',
                    brandingSettings: {},
                    initialSessionTitle,
                    invitationTrial: { id: now.id, revision: now.revision() },
                });
                return event.id;
            } catch (error) {
                trackFlow({ name: 'Checkout Error', from: 'wizard', code: flowErrorCode(error) });
                if (PUBLISHED_BEFORE.includes(getErrorCode(error))) {
                    const eventId = await now.findEvent().catch(() => null);
                    if (eventId) return eventId;
                }
                failed(error);
                // Changed in another tab after everything here was saved: the review shows it as it is now.
                if (isStaleRevision(error)) await now.reload();
                else if (Object.keys(getFieldErrors(error) ?? {}).length > 0) onDetailsRefused();
                return null;
            }
        },
        [createEvent, failed, onDetailsRefused, save],
    );

    // Everything before checkout. The event's id once it is exactly what the review says; null when checkout must not open.
    const prepare = useCallback(
        async (selection: Selection): Promise<string | null> => {
            if (!trial?.owned) return null;
            const { typed, plan, option } = selection;
            const eventId = trial.published?.event.id ?? (await create(trial, selection));
            if (!eventId) return null;
            try {
                const published = await loadPublishedTrial(eventId);
                trial.onPublished(published);
                if (!isUnpaid(published)) {
                    router.replace(routes.events.feed(eventId, { view: 'invitation' }));
                    return null;
                }
                const { event, billing } = published;
                if (billing.planTierCode !== plan.code) {
                    onOtherPlan(published);
                    onError(trial.texts.planChosen);
                    return null;
                }
                const move = movedReception(event, typed, receptionMove);
                const changes = eventChanges(event, billing.coverageOptionId, typed, option.id);
                if (Object.keys(changes).length > 0) await api.patch(endpoints.events.byId(eventId), changes);
                if (changes.mapsUrl !== undefined) onMapsUrl(changes.mapsUrl);
                if (move) {
                    setReceptionMove(move);
                    await api.patch(endpoints.eventSessions.byId(move.id), move.patch);
                    setReceptionMove(null);
                }
                return eventId;
            } catch (error) {
                return failed(error);
            }
        },
        [create, failed, onError, onMapsUrl, onOtherPlan, receptionMove, router, trial],
    );

    return { trial, saveDetails, isSavingDetails, prepare, receptionMove };
}

// plans: every plan of the event type on sale.
export function useCreateEventTrialView(
    plans: readonly PlanTierResponseDto[],
    plan: PlanTierResponseDto | undefined,
    option: CoverageOptionResponseDto | null,
    isSavingDetails: boolean,
): CreateEventTrialView | null {
    const trial = useCreateEventTrialContext();
    return useMemo(
        () =>
            trial && {
                isLocked: trial.published !== null,
                saving: trial.published ? null : savingAgainstSingles(plans, plan, option),
                isSavingDetails,
            },
        [isSavingDetails, option, plan, plans, trial],
    );
}
