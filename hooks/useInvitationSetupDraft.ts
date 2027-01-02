'use client';

import { useCallback, useMemo, useState } from 'react';

import type { useFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedUploadedMedia } from '@/hooks/useFeedUploadedMedia';
import { useInvitationEditorStore } from '@/hooks/useInvitationEditorStore';
import { useInvitationSections } from '@/hooks/useInvitationSections';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import type { EventDetailResponseDto, EventGiftAccountResponseDto, EventSessionResponseDto, MediaResponseDto } from '@/lib/api/types';
import { withoutFramedPhotos } from '@/lib/feedThemeFrame';
import { sameDocument } from '@/lib/invitation/drafts';
import { setupConfig, type SetupExtraId, type SetupStepId } from '@/lib/invitationSetup/config';
import { namesPatch, placeStepPatch, readDeadline, readEventValues, receptionChange, receptionSession, type SetupEventValues } from '@/lib/invitationSetup/eventValues';
import { type SetupContext, tickedExtras } from '@/lib/invitationSetup/extras';
import { setupMarker } from '@/lib/invitationSetup/opening';
import { copyCoverPhotoPlace, replaceDocument } from '@/lib/invitationSetup/sectionEdits';

export type SetupLayout = Pick<ReturnType<typeof useFeedLayout>, 'document' | 'revision' | 'themeSlug' | 'theme' | 'media' | 'pageTone' | 'slotTones'>;

// A picked cover photo: shown from the host's own file at once, and saved once the upload has an id.
export type SetupCover = { url: string; media: MediaResponseDto | null };

export type SetupAccount = { accountHolder: string; bankName: string; iban: string };

const NO_ACCOUNT: SetupAccount = { accountHolder: '', bankName: '', iban: '' };

export function readAccount(account: EventGiftAccountResponseDto | null): SetupAccount {
    return account ? { accountHolder: account.accountHolder, bankName: account.bankName, iban: account.iban } : NO_ACCOUNT;
}

type SetupDraftInput = {
    event: EventDetailResponseDto;
    // As they were when the wizard opened: a refetch meanwhile doesn't change what the host is filling in, only the picture links.
    layout: SetupLayout;
    sessions: EventSessionResponseDto[];
    account: EventGiftAccountResponseDto | null;
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// What the host types in the setup wizard, beside what the server holds: the event's own values, the invitation, the
// cover photo, the reply-by date and the gift account. Each step's save moves its part to the server's side
// (useInvitationSetupSaves); a step can also go back to it.
export function useInvitationSetupDraft({ event, layout, sessions, account }: SetupDraftInput) {
    const copy = useSectionCopy();
    const offered = useInvitationSections(event.eventType);
    const context = useMemo<SetupContext>(
        () => ({ eventType: event.eventType, modules: event.modules, offered, copy }),
        [event.eventType, event.modules, offered, copy],
    );

    // The server's side.
    const [saved, setSaved] = useState(() => {
        const document = withoutFramedPhotos(layout.document);
        const extras = setupConfig(event.eventType)?.extras ?? [];
        const reception = receptionSession(event.eventType, sessions);
        const facts = {
            finished: setupMarker(event) === 'done',
            hasOwnStops: sessions.some((session) => !session.isMain && !session.deletedAt && session !== reception),
            hasGiftAccount: account !== null,
        };
        return {
            event,
            sessions,
            account: readAccount(account),
            cover: null as SetupCover | null,
            layout: { ...layout, document },
            ticked: tickedExtras(document, extras, context, facts) as readonly SetupExtraId[],
        };
    });

    // The host's side.
    const { store, document } = useInvitationEditorStore(saved.layout.document, saved.layout.themeSlug ?? '');
    const [values, setValues] = useState<SetupEventValues>(() => readEventValues(event, sessions));
    // The invitation and the names as the wizard found them.
    const [opened] = useState(() => ({ document: saved.layout.document, names: values.names }));
    const [cover, setCover] = useState<SetupCover | null>(null);
    const [deadline, setDeadline] = useState(() => readDeadline(event));
    const [giftAccount, setGiftAccount] = useState<SetupAccount>(() => readAccount(account));
    const [ticked, setTicked] = useState<readonly SetupExtraId[]>(saved.ticked);
    // The links read last: the ones the wizard opened with stop working while it is open.
    const { media: savedMedia } = saved.layout;
    const { media: freshMedia } = layout;
    const pictures = useCallback((mediaId: string) => freshMedia(mediaId) ?? savedMedia(mediaId), [freshMedia, savedMedia]);
    const { media, remember } = useFeedUploadedMedia(pictures);

    const change = useCallback((patch: Partial<SetupEventValues>) => setValues((current) => ({ ...current, ...patch })), []);

    const savedValues = useMemo(() => readEventValues(saved.event, saved.sessions), [saved.event, saved.sessions]);
    const dirty =
        Object.keys(namesPatch(saved.event, values.names)).length > 0 ||
        Object.keys(placeStepPatch(saved.event, values)).length > 0 ||
        receptionChange(saved.event, saved.sessions, values, '').kind !== 'none' ||
        cover !== saved.cover ||
        deadline !== readDeadline(saved.event) ||
        !same(giftAccount, saved.account) ||
        !sameDocument(document, saved.layout.document);

    // Puts a step back to what is saved.
    const restore = useCallback(
        (step: Exclude<SetupStepId, 'role' | 'partner'>) => {
            if (step === 'names') change({ names: savedValues.names });
            else if (step === 'place') change({ ...savedValues, names: values.names });
            else if (step === 'photo') {
                setCover(saved.cover);
                store.getState().sync(copyCoverPhotoPlace(saved.layout.document));
            } else store.getState().sync(replaceDocument(saved.layout.document));
            if (step === 'extras') {
                setDeadline(readDeadline(saved.event));
                setGiftAccount(saved.account);
                setTicked(saved.ticked);
            }
        },
        [change, saved, savedValues, store, values.names],
    );

    return {
        context,
        opened,
        saved,
        savedValues,
        setSaved,
        store,
        document,
        values,
        change,
        cover,
        setCover,
        deadline,
        setDeadline,
        giftAccount,
        setGiftAccount,
        ticked,
        setTicked,
        media,
        remember,
        dirty,
        restore,
    };
}

export type InvitationSetupDraft = ReturnType<typeof useInvitationSetupDraft>;
