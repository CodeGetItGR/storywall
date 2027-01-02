'use client';

import { produce } from 'immer';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';

import { useFeedStart } from '@/hooks/useFeedStart';
import { usePreviewSessionLabels } from '@/hooks/usePreviewSessionLabels';
import { useTrialClaim } from '@/hooks/useTrialClaim';
import { useTrialPictureLinks } from '@/hooks/useTrialPictureLinks';
import { useTrialUploadConsent } from '@/hooks/useTrialUploadConsent';
import type { EventDetailResponseDto, EventSessionResponseDto } from '@/lib/api/types';
import type { EventWriter } from '@/lib/eventWriter';
import type { FeedLayoutView } from '@/lib/feedLayout';
import type { LayoutRecipe } from '@/lib/invitationSetup/extras';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { standInEvent } from '@/lib/invitationTrial/standInEvent';
import { trialCopyStart, type TrialStart } from '@/lib/invitationTrial/trialStart';
import { trialWriter } from '@/lib/invitationTrial/trialWriter';
import type { TrialDetails, TrialExtra } from '@/lib/invitationTrial/types';
import { createTrialCopy, type TrialCopy, type TrialCopyState, type TrialLost } from '@/lib/invitationTrial/workingCopy';

type VisitorTrialInput = {
    start: TrialStart;
    // The first save or photo created it.
    onStored: (id: string) => void;
    // It can't be saved any more.
    onLost: (lost: TrialLost) => void;
    // Opens the stored one again, after newer changes elsewhere.
    reload: () => Promise<void>;
};

export type VisitorTrial = Pick<TrialCopyState, 'id' | 'owned' | 'remembered' | 'status' | 'error'> & {
    // What the host's screens are given in place of an event.
    event: EventDetailResponseDto;
    sessions: EventSessionResponseDto[];
    layout: FeedLayoutView;
    details: TrialDetails;
    plans: TrialStart['plans'];
    setExtras: (extras: TrialExtra[]) => void;
    changeDocument: (recipe: LayoutRecipe) => void;
    // The setup guide's: a step waits until it is saved.
    writer: EventWriter;
    // Edit mode's and its settings': it saves by itself.
    editWriter: EventWriter;
    // Waits for the photos and the last save; false: not everything is saved.
    flush: () => Promise<boolean>;
    claim: () => Promise<boolean>;
    saveDetails: (details: TrialDetails) => Promise<boolean>;
    // Why flush or saveDetails said false; 'newer' after changes somewhere else.
    saveError: () => unknown | 'newer';
    revision: TrialCopy['revision'];
    // The event it became, if it did.
    findEvent: () => Promise<string | null>;
    reload: () => Promise<void>;
    track: TrialCopy['track'];
    consent: ReturnType<typeof useTrialUploadConsent>['dialog'];
};

const coverUrl = ({ content, imageUrls }: Pick<TrialCopyState, 'content' | 'imageUrls'>) => imageUrls[content.details.coverImageId ?? ''] ?? null;

// A visitor's invitation while it is open: one copy, and everything that changes it. The copy is this hook's own, outside the
// query cache, so signing in changes nothing on the screen.
export function useVisitorTrial({ start, onStored, onLost, reload }: VisitorTrialInput): VisitorTrial {
    const { eventType, modules } = start;
    const [createdAt] = useState(() => new Date().toISOString());
    const { ceremony: mainSessionTitle } = usePreviewSessionLabels(eventType);
    const eventOf = useCallback(
        (details: TrialDetails, url: string | null) => standInEvent({ eventType, details, coverUrl: url, modules, createdAt, mainSessionTitle }),
        [createdAt, eventType, mainSessionTitle, modules],
    );
    const feedStart = useFeedStart(useMemo(() => eventOf(EMPTY_TRIAL_DETAILS, null), [eventOf]));
    const [{ base, copy }] = useState(() => {
        const { layout, copy: opened } = trialCopyStart(start, feedStart);
        return { base: layout, copy: createTrialCopy(opened) };
    });
    useEffect(() => copy.start(), [copy]);

    const state = useStore(copy.store);
    const { id, lost, content, imageUrls } = state;
    const { upload, dialog } = useTrialUploadConsent(copy);
    useTrialClaim(copy);
    useTrialPictureLinks(copy);
    useEffect(() => {
        if (id) onStored(id);
    }, [id, onStored]);
    useEffect(() => {
        if (lost) onLost(lost);
    }, [lost, onLost]);

    const url = coverUrl(state);
    const event = useMemo(() => eventOf(content.details, url), [content.details, eventOf, url]);
    const layout = useMemo<FeedLayoutView>(
        () => ({
            ...base,
            document: content.document,
            themeSlug: content.themeSlug,
            revision: 0,
            media: (mediaId) => imageUrls[mediaId] ?? base.media(mediaId),
        }),
        [base, content.document, content.themeSlug, imageUrls],
    );
    const [writer, editWriter] = useMemo(() => {
        // As the copy is when it is asked, which may be before the next render.
        const now = () => eventOf(copy.store.getState().content.details, coverUrl(copy.store.getState()));
        const input = { event: now, sessions: () => now().sessions ?? [], upload };
        return [trialWriter(copy, { ...input, wait: true }), trialWriter(copy, { ...input, wait: false })];
    }, [copy, eventOf, upload]);

    const publishing = useMemo(
        () => ({
            setExtras: (extras: TrialExtra[]) => copy.change({ details: { ...copy.store.getState().content.details, extras } }),
            changeDocument: (recipe: LayoutRecipe) => copy.change({ document: produce(copy.store.getState().content.document, recipe) }),
            saveDetails: (details: TrialDetails) => {
                copy.change({ details });
                return copy.settle();
            },
            saveError: () => (copy.store.getState().status === 'conflict' ? 'newer' : copy.store.getState().error),
            revision: copy.revision,
            findEvent: async () => (await copy.load()).eventId,
        }),
        [copy],
    );

    return {
        id,
        owned: state.owned,
        remembered: state.remembered,
        status: state.status,
        error: state.error,
        event,
        sessions: event.sessions ?? [],
        layout,
        details: content.details,
        plans: start.plans,
        writer,
        editWriter,
        flush: copy.settle,
        claim: copy.claim,
        ...publishing,
        reload,
        track: copy.track,
        consent: dialog,
    };
}
