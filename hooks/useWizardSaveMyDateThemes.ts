'use client';

import { useCallback, useMemo } from 'react';

import type { ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import { useInvitationThemeCards } from '@/hooks/useInvitationThemeCards';
import { isSaveMyDateThemeStepAvailable, pickedSaveMyDateTheme } from '@/lib/createEventSaveMyDateTheme';
import { invitationThemeChoice, readThemeChoice } from '@/lib/feedThemes';

// The wizard's Save my date theme cards (KAN-345), drawn as the Theme page draws them, one always picked.
export function useWizardSaveMyDateThemes({
    uses,
    eventType,
    picked,
    onPick,
}: {
    uses: boolean;
    eventType: string;
    picked: string | null;
    onPick: (slug: string) => void;
}) {
    const themeCards = useInvitationThemeCards(eventType, { enabled: uses });
    const slugs = useMemo(() => themeCards.cards.map((card) => card.slug), [themeCards.cards]);
    const pickedSlug = uses ? pickedSaveMyDateTheme(picked, slugs) : null;
    const available = isSaveMyDateThemeStepAvailable({ uses, isLoading: themeCards.isLoading, count: slugs.length });

    const options = useMemo<ThemeRadioOption[]>(
        () =>
            themeCards.cards.map((card) => ({
                id: invitationThemeChoice(card.slug),
                presetId: invitationThemeChoice(card.slug),
                label: card.name,
                backgroundColor: card.cardColor,
                illustrationUrl: card.illustrationUrl,
                titleColor: card.titleColor,
                headingFont: null,
                titleFontFamily: card.titleFontFamily,
                neutralSwatch: true,
                selected: card.slug === pickedSlug,
            })),
        [themeCards.cards, pickedSlug],
    );

    const select = useCallback(
        (choice: string | null) => {
            const slug = readThemeChoice(choice);
            if (slug) onPick(slug);
        },
        [onPick],
    );

    const nameOf = useCallback((slug: string) => themeCards.cards.find((card) => card.slug === slug)?.name ?? slug, [themeCards.cards]);

    return { available, isLoading: uses && themeCards.isLoading, options, pickedSlug, select, nameOf, fontFaces: themeCards.fontFaces };
}

export type WizardSaveMyDateThemes = ReturnType<typeof useWizardSaveMyDateThemes>;
