'use client';

import { useLocale } from 'next-intl';
import { useCallback, useState } from 'react';

import { useInvitationReadyTexts } from '@/hooks/useInvitationReadyTexts';
import type { InvitationSetupDraft } from '@/hooks/useInvitationSetupDraft';
import { type InvitationReadyText, readyTextLanguage } from '@/lib/invitation/readyTexts';
import { extraFormSection } from '@/lib/invitationSetup/extras';
import { setSetupText } from '@/lib/invitationSetup/sectionEdits';

const NO_TEXTS: InvitationReadyText[] = [];

// The invitation text: one of the ready ones, or the host's own words.
export function useInvitationSetupTexts({ store, document, context }: InvitationSetupDraft) {
    const query = useInvitationReadyTexts(context.eventType, readyTextLanguage(useLocale()), true);
    const texts = query.data ?? NO_TEXTS;
    const text = extraFormSection(document, 'invitation')?.data.text ?? '';
    const match = texts.find((item) => item.body.trim() === text.trim());
    // The host's own words stay while they look at the ready texts.
    const [own, setOwn] = useState<string | null>(null);
    const [picksOwn, setPicksOwn] = useState(false);
    // Nothing to choose from: the host writes their own.
    const noneReady = query.isSuccess && texts.length === 0;
    const writing = noneReady || picksOwn || (!query.isLoading && text.trim() !== '' && !match);

    const write = useCallback((value: string) => store.getState().sync(setSetupText(value, context)), [context, store]);

    function pick(body: string) {
        if (writing) setOwn(text);
        setPicksOwn(false);
        write(body);
    }

    function pickOwn() {
        if (writing) return;
        setPicksOwn(true);
        write(own ?? '');
    }

    return {
        texts,
        noneReady,
        isLoading: query.isLoading,
        isError: query.isError,
        retry: query.refetch,
        checked: writing ? null : (match?.id ?? null),
        writing,
        text,
        pick,
        pickOwn,
        write,
    };
}
