'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { useFeedStart } from '@/hooks/useFeedStart';
import { type InvitationSetupDraft, readAccount } from '@/hooks/useInvitationSetupDraft';
import { useInvitationSetupTarget } from '@/hooks/useInvitationSetupTarget';
import { getFieldErrors } from '@/lib/api/errors';
import type { EventGiftAccountResponseDto, EventPatchDto, EventSessionResponseDto } from '@/lib/api/types';
import type { EventWriter } from '@/lib/eventWriter';
import { readFeedLayout } from '@/lib/feedLayout';
import { isDraftPhotoLimit } from '@/lib/invitation/draftPhotos';
import { isStaleRevision, sameDocument } from '@/lib/invitation/drafts';
import {
    deadlinePatch,
    namesPatch,
    placeStepPatch,
    readNames,
    receptionChange,
    receptionSession,
    savedEventValues,
} from '@/lib/invitationSetup/eventValues';
import { setPartnerNames } from '@/lib/invitationSetup/extras';
import { mergeSetupChanges } from '@/lib/invitationSetup/mergeLayout';
import { replaceDocument } from '@/lib/invitationSetup/sectionEdits';
import { trialRefusal } from '@/lib/invitationTrial/refusals';

// The layout couldn't be saved: said in the editor's own words, not the server's. Before there is an event, the server's
// reason for taking nothing is said instead.
class LayoutSaveError extends Error {
    readonly photoLimit: boolean;
    constructor(cause: unknown) {
        super(undefined, { cause });
        // More photos than an unpaid event may use.
        this.photoLimit = isDraftPhotoLimit(cause);
    }
}

type SavesInput = {
    draft: InvitationSetupDraft;
    // The account in full: its note isn't shown here, and the save replaces the whole account.
    account: EventGiftAccountResponseDto | null;
    writer?: EventWriter;
};

// Saves what the host typed in the setup wizard, one step at a time. Each answers whether it went through; when it
// didn't, everything typed stays and `error` says why.
export function useInvitationSetupSaves({ draft, account, writer }: SavesInput) {
    const { saved, setSaved, store, values, cover, deadline, giftAccount, ticked, context } = draft;
    const t = useTranslations('FeedEditor');
    const tPhotos = useTranslations('InvitationEditor.photos.errors');
    const tPlaces = useTranslations('InvitationEditor.sectionSettings.places');
    const toErrorMessage = useApiErrorMessage();
    const start = useFeedStart(saved.event, { forEditing: true });
    const reception = receptionSession(saved.event.eventType, saved.sessions);

    const target = useInvitationSetupTarget(saved.event.id, reception?.id ?? '', writer);

    // A second tap lands before `saving` re-renders.
    const inFlight = useRef(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const clearError = useCallback(() => setError(null), []);
    const isBusy = useCallback(() => inFlight.current, []);

    // describe: a step's own words for what went wrong; null when the step says it itself.
    const run = useCallback(
        async (job: () => Promise<void>, describe?: (cause: unknown) => string | null): Promise<boolean> => {
            if (inFlight.current) return false;
            inFlight.current = true;
            setSaving(true);
            setError(null);
            try {
                await job();
                return true;
            } catch (cause) {
                const fields = getFieldErrors(cause);
                if (describe) setError(describe(cause));
                else if (cause instanceof LayoutSaveError && !trialRefusal(cause.cause)) setError(cause.photoLimit ? tPhotos('draftFull') : t('saveFailed'));
                else setError((fields && Object.values(fields)[0]) ?? toErrorMessage(cause instanceof LayoutSaveError ? cause.cause : cause));
                return false;
            } finally {
                inFlight.current = false;
                setSaving(false);
            }
        },
        [t, tPhotos, toErrorMessage],
    );

    const saveEvent = useCallback(
        async (patch: EventPatchDto) => {
            if (Object.keys(patch).length === 0) return;
            const answer = await target.saveEvent(patch);
            setSaved((current) => ({ ...current, event: savedEventValues(current.event, answer) }));
        },
        [setSaved, target],
    );

    // Someone else may have saved the invitation meanwhile: then theirs is read, the wizard's changes go on top, and it
    // is sent once more.
    const saveLayout = useCallback(async () => {
        const base = saved.layout;
        const document = store.getState().document;
        if (sameDocument(base.document, document)) return;
        try {
            const { revision } = await target.saveLayout({ revision: base.revision, themeSlug: base.themeSlug || null, document });
            setSaved((current) => ({ ...current, layout: { ...current.layout, document, revision } }));
        } catch (cause) {
            if (!isStaleRevision(cause)) throw new LayoutSaveError(cause);
            try {
                const latest = readFeedLayout(await target.latestLayout(), saved.event.theme, start);
                const merged = mergeSetupChanges(base.document, document, latest.document);
                const { revision } = await target.saveLayout({ revision: latest.revision, themeSlug: latest.themeSlug || null, document: merged });
                setSaved((current) => ({ ...current, layout: { ...latest, document: merged, revision } }));
                store.getState().sync(replaceDocument(merged));
            } catch (retryCause) {
                throw new LayoutSaveError(retryCause);
            }
        }
    }, [saved.event.theme, saved.layout, setSaved, start, store, target]);

    const saveNames = useCallback(
        () =>
            run(async () => {
                const before = readNames(saved.event);
                await saveEvent(namesPatch(saved.event, values.names));
                // The sections that name the partners follow, once the event has the names.
                store.getState().sync(setPartnerNames(before, values.names, context));
                await saveLayout();
            }),
        [context, run, saveEvent, saveLayout, saved.event, store, values.names],
    );

    const saveReception = useCallback(
        async (change: ReturnType<typeof receptionChange>): Promise<EventSessionResponseDto[]> => {
            const { sessions } = saved;
            if (change.kind === 'create') return [...sessions, await target.createSession(change.input)];
            if (change.kind === 'update') {
                const next = await target.updateSession(change.id, change.patch);
                return sessions.map((session) => (session.id === next.id ? next : session));
            }
            if (change.kind === 'delete') {
                await target.deleteSession(change.id);
                return sessions.filter((session) => session.id !== change.id);
            }
            return sessions;
        },
        [saved, target],
    );

    // The event's part counts as saved only once the reception is too: trying again sends both, which changes nothing
    // the second time.
    const savePlaces = useCallback(
        () =>
            run(async () => {
                const patch = placeStepPatch(saved.event, values);
                const change = receptionChange(saved.event, saved.sessions, values, tPlaces('reception'));
                const answer = Object.keys(patch).length > 0 ? await target.saveEvent(patch) : null;
                const sessions = await saveReception(change);
                setSaved((current) => ({ ...current, sessions, event: answer ? savedEventValues(current.event, answer) : current.event }));
            }),
        [run, saveReception, saved.event, saved.sessions, setSaved, tPlaces, target, values],
    );

    const savePhoto = useCallback(
        () =>
            run(async () => {
                if (cover?.media && cover !== saved.cover) {
                    await saveEvent({ coverMediaId: cover.media.id });
                    setSaved((current) => ({ ...current, cover }));
                }
                // Last: the photo's place in the theme's frame is kept for the event's cover photo only.
                await saveLayout();
            }),
        [cover, run, saveEvent, saveLayout, saved.cover, setSaved],
    );

    const saveInvitation = useCallback(() => run(saveLayout), [run, saveLayout]);

    const saveTools = useCallback(async () => {
        await saveEvent(deadlinePatch(saved.event, deadline));
        const { iban, bankName, accountHolder } = giftAccount;
        if (iban.trim() && JSON.stringify(giftAccount) !== JSON.stringify(saved.account)) {
            const next = await target.saveGiftAccount({ iban, bankName: bankName.trim(), accountHolder: accountHolder.trim(), note: account?.note ?? undefined });
            setSaved((current) => ({ ...current, account: readAccount(next) }));
        }
    }, [account?.note, deadline, giftAccount, saveEvent, saved.account, saved.event, setSaved, target]);

    // around: saves something of its own together with these.
    const saveExtras = useCallback(
        (around: (save: () => Promise<void>) => Promise<void> = (save) => save()) =>
            run(async () => {
                await around(async () => {
                    await saveTools();
                    await saveLayout();
                });
                setSaved((current) => ({ ...current, ticked }));
            }),
        [run, saveLayout, saveTools, setSaved, ticked],
    );

    return { saving, error, clearError, isBusy, run, saveNames, savePlaces, savePhoto, saveInvitation, saveExtras };
}
