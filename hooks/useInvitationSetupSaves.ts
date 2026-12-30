'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { useUpdateEvent } from '@/hooks/useEvent';
import { useCreateEventSession, useDeleteEventSession, useUpdateEventSession } from '@/hooks/useEventSessions';
import { fetchFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedLayoutSave } from '@/hooks/useFeedLayoutSave';
import { useFeedStart } from '@/hooks/useFeedStart';
import { useSaveGiftAccount } from '@/hooks/useGiftAccount';
import { type InvitationSetupDraft, readAccount } from '@/hooks/useInvitationSetupDraft';
import { getFieldErrors } from '@/lib/api/errors';
import type { EventGiftAccountResponseDto, EventPatchDto, EventSessionResponseDto } from '@/lib/api/types';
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

// The layout couldn't be saved: said in the editor's own words, not the server's.
class LayoutSaveError extends Error {
    readonly photoLimit: boolean;
    constructor(cause: unknown) {
        super();
        // More photos than an unpaid event may use.
        this.photoLimit = isDraftPhotoLimit(cause);
    }
}

type SavesInput = {
    draft: InvitationSetupDraft;
    // The account in full: its note isn't shown here, and the save replaces the whole account.
    account: EventGiftAccountResponseDto | null;
};

// Saves what the host typed in the setup wizard, one step at a time. Each answers whether it went through; when it
// didn't, everything typed stays and `error` says why.
export function useInvitationSetupSaves({ draft, account }: SavesInput) {
    const { saved, setSaved, store, values, cover, deadline, giftAccount, ticked, context } = draft;
    const eventId = saved.event.id;
    const t = useTranslations('FeedEditor');
    const tPhotos = useTranslations('InvitationEditor.photos.errors');
    const tPlaces = useTranslations('InvitationEditor.sectionSettings.places');
    const toErrorMessage = useApiErrorMessage();
    const start = useFeedStart(saved.event, { forEditing: true });
    const reception = receptionSession(saved.event.eventType, saved.sessions);

    const { mutateAsync: patchEvent } = useUpdateEvent(eventId);
    const { mutateAsync: createSession } = useCreateEventSession();
    const { mutateAsync: updateSession } = useUpdateEventSession(reception?.id ?? '', eventId);
    const { mutateAsync: deleteSession } = useDeleteEventSession(eventId);
    const { mutateAsync: putLayout } = useFeedLayoutSave(eventId);
    const { mutateAsync: putAccount } = useSaveGiftAccount(eventId);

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
                else if (cause instanceof LayoutSaveError) setError(cause.photoLimit ? tPhotos('draftFull') : t('saveFailed'));
                else setError((fields && Object.values(fields)[0]) ?? toErrorMessage(cause));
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
            const answer = await patchEvent(patch);
            setSaved((current) => ({ ...current, event: savedEventValues(current.event, answer) }));
        },
        [patchEvent, setSaved],
    );

    // Someone else may have saved the invitation meanwhile: then theirs is read, the wizard's changes go on top, and it
    // is sent once more.
    const saveLayout = useCallback(async () => {
        const base = saved.layout;
        const document = store.getState().document;
        if (sameDocument(base.document, document)) return;
        try {
            const { revision } = await putLayout({ revision: base.revision, themeSlug: base.themeSlug || null, document });
            setSaved((current) => ({ ...current, layout: { ...current.layout, document, revision } }));
        } catch (cause) {
            if (!isStaleRevision(cause)) throw new LayoutSaveError(cause);
            try {
                const latest = readFeedLayout(await fetchFeedLayout(eventId), saved.event.theme, start);
                const merged = mergeSetupChanges(base.document, document, latest.document);
                const { revision } = await putLayout({ revision: latest.revision, themeSlug: latest.themeSlug || null, document: merged });
                setSaved((current) => ({ ...current, layout: { ...latest, document: merged, revision } }));
                store.getState().sync(replaceDocument(merged));
            } catch (retryCause) {
                throw new LayoutSaveError(retryCause);
            }
        }
    }, [eventId, putLayout, saved.event.theme, saved.layout, setSaved, start, store]);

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
            if (change.kind === 'create') return [...sessions, await createSession(change.input)];
            if (change.kind === 'update') {
                const next = await updateSession(change.patch);
                return sessions.map((session) => (session.id === next.id ? next : session));
            }
            if (change.kind === 'delete') {
                await deleteSession(change.id);
                return sessions.filter((session) => session.id !== change.id);
            }
            return sessions;
        },
        [createSession, deleteSession, saved, updateSession],
    );

    // The event's part counts as saved only once the reception is too: trying again sends both, which changes nothing
    // the second time.
    const savePlaces = useCallback(
        () =>
            run(async () => {
                const patch = placeStepPatch(saved.event, values);
                const change = receptionChange(saved.event, saved.sessions, values, tPlaces('reception'));
                const answer = Object.keys(patch).length > 0 ? await patchEvent(patch) : null;
                const sessions = await saveReception(change);
                setSaved((current) => ({ ...current, sessions, event: answer ? savedEventValues(current.event, answer) : current.event }));
            }),
        [patchEvent, run, saveReception, saved.event, saved.sessions, setSaved, tPlaces, values],
    );

    const savePhoto = useCallback(
        () =>
            run(async () => {
                if (!cover?.media || cover === saved.cover) return;
                await saveEvent({ coverMediaId: cover.media.id });
                setSaved((current) => ({ ...current, cover }));
            }),
        [cover, run, saveEvent, saved.cover, setSaved],
    );

    const saveInvitation = useCallback(() => run(saveLayout), [run, saveLayout]);

    const saveTools = useCallback(async () => {
        await saveEvent(deadlinePatch(saved.event, deadline));
        const { iban, bankName, accountHolder } = giftAccount;
        if (iban.trim() && JSON.stringify(giftAccount) !== JSON.stringify(saved.account)) {
            const next = await putAccount({ iban, bankName: bankName.trim(), accountHolder: accountHolder.trim(), note: account?.note ?? undefined });
            setSaved((current) => ({ ...current, account: readAccount(next) }));
        }
    }, [account?.note, deadline, giftAccount, putAccount, saveEvent, saved.account, saved.event, setSaved]);

    const saveExtras = useCallback(
        () =>
            run(async () => {
                await saveTools();
                await saveLayout();
                setSaved((current) => ({ ...current, ticked }));
            }),
        [run, saveLayout, saveTools, setSaved, ticked],
    );

    return { saving, error, clearError, isBusy, run, saveNames, savePlaces, savePhoto, saveInvitation, saveExtras };
}
