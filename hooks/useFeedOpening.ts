'use client';

import { useLocale } from 'next-intl';
import { useCallback, useEffect, useMemo } from 'react';

import type { FeedOpeningChoices } from '@/components/feed/edit/FeedOpeningPicker';
import type { FeedEditSession } from '@/hooks/useFeedEditSession';
import type { useFeedOpeningPreview } from '@/hooks/useFeedOpeningPreview';
import type { FeedTopView } from '@/hooks/useFeedTop';
import { lookOrNull, type ShownOpening } from '@/hooks/useInvitationOpening';
import { useIsDemoRoute } from '@/hooks/useIsDemoRoute';
import { useReadyOpening } from '@/hooks/useReadyOpening';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { setFeedOpening } from '@/lib/feedEditTheme';
import type { OpeningLookSource } from '@/lib/openings/openingLook';
import { NO_OPENING, type OpeningChoice, openingOf } from '@/lib/openings/openings';
import { openingWords } from '@/lib/openings/openingWords';
import { focusStillWithThemeSheet } from '@/lib/themeSheetFocus';

type FeedOpeningInput = {
    event: EventDetailResponseDto;
    // The title as typed, held until Save.
    title: string;
    session: Pick<FeedEditSession, 'store' | 'saving' | 'switching'>;
    view: Pick<FeedTopView, 'opening'> & OpeningLookSource;
    preview: ReturnType<typeof useFeedOpeningPreview>;
    // The host is still in the Theme sheet, not closing it, leaving or saving.
    inSheet: boolean;
};

// The invitation's opening in edit mode: the host's choices in the Theme sheet, held until Save, and playing the one held.
export function useFeedOpening({ event, title, session, view, preview, inSheet }: FeedOpeningInput) {
    const locale = useLocale();
    const isDemo = useIsDemoRoute();
    const held = openingOf(view.opening, isDemo ? null : event.createdAt);
    const { ctx, themeId, backdrop, pageBackground, defaultLook, frame } = view;
    // Edit mode has no error boundary of its own: a look that can't be read leaves the opening out, not the unsaved edits.
    const look = useMemo(
        () => lookOrNull({ ctx, themeId, backdrop, pageBackground, defaultLook, frame }),
        [ctx, themeId, backdrop, pageBackground, defaultLook, frame],
    );
    const words = useMemo(() => openingWords({ ...event, title }, locale), [event, title, locale]);

    const { store, saving, switching } = session;
    const disabled = saving || switching;
    const value: OpeningChoice = held ?? NO_OPENING;
    const onPick = useCallback(
        (choice: OpeningChoice) => {
            if (!disabled && choice !== value) store.getState().edit(setFeedOpening(choice));
        },
        [disabled, store, value],
    );

    const { loading, playing, returned, play, show, stop, settle } = preview;
    // Moving on while it loads, or picking none, calls it off. Another pick loads that one instead.
    if (loading && (!inSheet || !held)) stop();
    // One that can't load leaves the host in the sheet.
    const Component = useReadyOpening(loading || playing ? held : null, look, stop);
    // A theme still loading is waited for, so it never starts in the old look.
    const ready = loading && inSheet && !switching && Component !== null;
    // It comes up over the Theme sheet only: a host who has gone on to something else stays with that.
    useEffect(() => {
        if (!ready) return;
        if (focusStillWithThemeSheet()) show();
        else stop();
    }, [ready, show, stop]);

    // Back from it while leaving or saving: there is no button to put the host on.
    useEffect(() => {
        if (returned && !inSheet) settle();
    }, [returned, inSheet, settle]);

    const choices: FeedOpeningChoices | null = look && {
        value,
        look,
        words,
        disabled,
        loading,
        returned: returned && inSheet,
        onPick,
        onPreview: play,
        onReturned: settle,
    };
    return {
        choices,
        words,
        shown: playing && held && look && Component ? ({ id: held, Component, look } satisfies ShownOpening) : null,
    };
}
