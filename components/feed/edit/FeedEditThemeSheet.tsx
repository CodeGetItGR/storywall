'use client';

import type { FeedOpeningChoices } from '@/components/feed/edit/FeedOpeningPicker';
import { FeedThemeSheet } from '@/components/feed/edit/FeedThemeSheet';
import type { FeedEditSession } from '@/hooks/useFeedEditSession';
import { useFeedEditThemeGrid } from '@/hooks/useFeedEditThemeGrid';
import { useFeedThemeTypography } from '@/hooks/useFeedThemeTypography';
import type { EventDetailResponseDto } from '@/lib/api/types';

type FeedEditThemeSheetProps = {
    event: EventDetailResponseDto;
    session: FeedEditSession;
    // Null where the event's look can't be read.
    opening: FeedOpeningChoices | null;
    // Off: the invitation designs alone, without Social Feed's themes and "No theme".
    wallThemes?: boolean;
    open: boolean;
    isDesktop: boolean;
    onClose: () => void;
};

// Edit mode's Theme sheet, with the themes the event can wear. Without Save my date it isn't drawn, so no theme loads.
export function FeedEditThemeSheet({ event, session, opening, wallThemes = true, open, isDesktop, onClose }: FeedEditThemeSheetProps) {
    const grid = useFeedEditThemeGrid(event, session, wallThemes);
    const pairings = useFeedThemeTypography(event, session);

    return (
        <FeedThemeSheet
            open={open}
            isDesktop={isDesktop}
            options={grid.options}
            fontFaces={grid.fontFaces}
            hasInvitationThemes={grid.hasInvitationThemes}
            disabled={grid.disabled}
            previewTitle={grid.previewTitle}
            pairings={pairings}
            opening={opening}
            onSelect={grid.select}
            onClose={onClose}
        />
    );
}
