'use client';

import { useLocale } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import { useInvitationReadyTexts } from '@/hooks/useInvitationReadyTexts';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import { type InvitationReadyText, readyTextLanguage, setInvitationText } from '@/lib/invitation/readyTexts';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';

const NO_TEXTS: InvitationReadyText[] = [];

// The ready-made texts in the open block's sheet (KAN-341): only for the invitation text section. The row shows once
// there are texts for the event type in the app's language (or the list failed, so the host can try again); none hides
// it. A pick replaces the section's text as one undo step, and the list stays open so the host can try another.
export function useFeedReadyTexts(
    store: InvitationEditorStore,
    section: InvitationSection | null,
    theme: ThemeDesign,
    eventType: string | null,
) {
    const language = readyTextLanguage(useLocale());
    const invitation = section?.type === 'invitation' ? section : null;
    const query = useInvitationReadyTexts(eventType, language, invitation !== null);
    const texts = query.data ?? NO_TEXTS;
    // The section whose list is open. Closing the sheet, or opening another block's, forgets it: the pencil always opens on
    // the settings.
    const [listFor, setListFor] = useState<string | null>(null);
    const sectionId = invitation?.id ?? null;
    if (listFor !== null && listFor !== sectionId) setListFor(null);

    const openList = useCallback(() => setListFor(sectionId), [sectionId]);
    const closeList = useCallback(() => setListFor(null), []);
    const { refetch } = query;
    const retry = useCallback(() => void refetch(), [refetch]);

    const currentText = invitation?.data.text ?? null;
    // The list shows each text in the font the section draws it in.
    const textFont = invitation?.textStyles.text?.font;
    const font = textFont && textFont !== 'inherit' ? textFont : theme.fonts.body;
    const pick = useCallback(
        (text: InvitationReadyText) => {
            if (sectionId && text.body !== currentText) store.getState().edit(setInvitationText(sectionId, text.body));
        },
        [currentText, sectionId, store],
    );

    const failed = query.isError;
    const available = invitation !== null && (texts.length > 0 || failed);
    const listOpen = available && listFor !== null && listFor === sectionId;

    return useMemo(
        () =>
            available
                ? {
                      listOpen,
                      texts,
                      loading: query.isFetching && texts.length === 0,
                      failed: failed && texts.length === 0,
                      currentText,
                      font,
                      openList,
                      closeList,
                      retry,
                      pick,
                  }
                : null,
        [available, closeList, currentText, failed, font, listOpen, openList, pick, query.isFetching, retry, texts],
    );
}

// null: the open block offers no ready-made texts.
export type FeedReadyTexts = NonNullable<ReturnType<typeof useFeedReadyTexts>>;
