'use client';

import { useCallback, useMemo } from 'react';

import type { ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import type { FeedEditSession } from '@/hooks/useFeedEditSession';
import { useInvitationThemeCards } from '@/hooks/useInvitationThemeCards';
import { useThemePicker } from '@/hooks/useThemePicker';
import { useNoThemeCard, useWallThemeOptions } from '@/hooks/useWallThemeOptions';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isSameColor, WHITE } from '@/lib/colorCircles';
import { themePreviewTitle } from '@/lib/eventTheme';
import { presetAsEventTheme, type WallPick } from '@/lib/feedEditTheme';
import { invitationThemeChoice, readThemeChoice } from '@/lib/feedThemes';
import { hasHostThemes } from '@/lib/invitation/themeCatalogue';

type ThemeGridSession = Pick<FeedEditSession, 'themeSlug' | 'heldWall' | 'background' | 'switching' | 'saving' | 'pickInvitation' | 'pickWall'>;

// Edit mode's theme cards: the wall themes, then the event type's Save my date themes, with the held pick
// marked. A pick goes to the session and is saved with the rest. An event that can't pick wall themes (no
// `theme` module) still gets "No theme", drawn in its current wall look: it takes the feed back to that look
// and leaves the event's theme as it is. Otherwise "No theme" is the white page and its card is white: the one
// colour on offer (owner 2026-12-27). A page colour saved while the sheet still had colours stays until a card is
// picked, and meanwhile no card is the current one; a saved white is "No theme".
// wallThemes: off, only the Save my date themes are offered.
export function useFeedEditThemeGrid(event: EventDetailResponseDto, session: ThemeGridSession, wallThemes = true) {
    const picker = useThemePicker(event, true);
    const onWall = session.themeSlug === '';
    const wallCards = useWallThemeOptions(picker, { checkable: onWall });
    const themeCards = useInvitationThemeCards(event.eventType, { enabled: hasHostThemes(event.eventType) });
    const held = onWall ? session.heldWall : undefined;
    const ownLook = useNoThemeCard(event.theme, onWall);
    // "No theme" is the plain white page.
    const plainIsWhite = picker.available || event.theme === null;
    const hasColor = session.background !== undefined && !(plainIsWhite && isSameColor(session.background, WHITE));

    const wallOptions: ThemeRadioOption[] = picker.available
        ? wallCards.map((option) => (held ? { ...option, selected: option.presetId === held.presetId } : option))
        : [ownLook];
    const plainFirst = wallOptions.map((option) =>
        option.presetId === null
            ? { ...option, backgroundColor: plainIsWhite ? WHITE : option.backgroundColor, selected: option.selected && !hasColor }
            : option,
    );
    const invitationOptions: ThemeRadioOption[] = themeCards.cards.map((card) => ({
        id: invitationThemeChoice(card.slug),
        presetId: invitationThemeChoice(card.slug),
        label: card.name,
        backgroundColor: card.cardColor,
        illustrationUrl: card.illustrationUrl,
        titleColor: card.titleColor,
        headingFont: null,
        titleFontFamily: card.titleFontFamily,
        neutralSwatch: true,
        selected: session.themeSlug === card.slug,
    }));

    const { available, presets, isApplied } = picker;
    const { pickInvitation, pickWall } = session;
    const ownTheme = event.theme;
    // "No theme": without wall themes it is the event's own wall look, already applied.
    const plain = useMemo<WallPick>(
        () => (available ? { presetId: null, theme: null, applied: isApplied(null) } : { presetId: null, theme: ownTheme, applied: true }),
        [available, isApplied, ownTheme],
    );
    const select = useCallback(
        (choice: string | null) => {
            const slug = readThemeChoice(choice);
            if (slug !== null) {
                void pickInvitation(slug);
                return;
            }
            if (choice === null) {
                void pickWall(plain);
                return;
            }
            // An applied theme that is no longer offered can't be picked again.
            const preset = available ? presets.find((item) => item.id === choice) : undefined;
            if (preset) void pickWall({ presetId: choice, theme: presetAsEventTheme(preset), applied: isApplied(choice) });
        },
        [available, isApplied, pickInvitation, pickWall, plain, presets],
    );

    const options = wallThemes ? [...plainFirst, ...invitationOptions] : invitationOptions;
    return {
        options,
        fontFaces: themeCards.fontFaces,
        // The event's title, drawn in each card's font.
        previewTitle: themePreviewTitle(event.title),
        hasInvitationThemes: invitationOptions.length > 0,
        // The session ignores picks while one loads or Save is on its way; the cards say so by being disabled.
        disabled: session.switching || session.saving || picker.isLoading,
        select,
    };
}
