'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import {
    EDITOR_TOUR_DELAY_MS,
    EDITOR_TOUR_SEEN_KEY,
    EDITOR_TOUR_STEPS,
    type EditorTourStep,
    hasSeenEditorTour,
    markEditorTourSeen,
} from '@/lib/invitation/editorTour';

function browserStorage(): Storage | null {
    try {
        return window.localStorage;
    } catch {
        return null;
    }
}

type TourStepLike = { id: string; target: string | null };

type UseEditorTourOptions<S extends TourStepLike> = {
    autoStart?: boolean;
    // The tour's steps and where it remembers it was seen: the Save my date editor's unless given.
    steps?: readonly S[];
    seenKey?: string;
    // The steps to show, read as the tour starts, so parts drawn after the editor opened count.
    pick?: (steps: readonly S[]) => readonly S[];
};

// An editor tour's steps. It opens by itself the first time this browser opens the editor.
export function useEditorTour<S extends TourStepLike = EditorTourStep>({
    autoStart = true,
    steps = EDITOR_TOUR_STEPS as unknown as readonly S[],
    seenKey = EDITOR_TOUR_SEEN_KEY,
    pick,
}: UseEditorTourOptions<S> = {}) {
    const [shown, setShown] = useState<readonly S[]>(steps);
    const [index, setIndex] = useState<number | null>(null);
    const last = shown.length - 1;
    // The latest step list and pick, read only when the tour opens.
    const choose = useRef(() => (pick ? pick(steps) : steps));
    useEffect(() => {
        choose.current = () => (pick ? pick(steps) : steps);
    }, [pick, steps]);

    // Marked once it shows, so a refresh after that doesn't bring it back.
    const open = useCallback(() => {
        markEditorTourSeen(browserStorage(), seenKey);
        const chosen = choose.current();
        if (chosen.length === 0) return;
        setShown(chosen);
        setIndex(0);
    }, [seenKey]);

    useEffect(() => {
        if (!autoStart || hasSeenEditorTour(browserStorage(), seenKey)) return;
        const timer = setTimeout(open, EDITOR_TOUR_DELAY_MS);
        return () => clearTimeout(timer);
    }, [autoStart, open, seenKey]);

    const next = useCallback(() => setIndex((current) => (current === null || current >= last ? null : current + 1)), [last]);
    const back = useCallback(() => setIndex((current) => (current === null ? null : Math.max(0, current - 1))), []);
    const close = useCallback(() => setIndex(null), []);

    return {
        isOpen: index !== null,
        step: index === null ? null : (shown[index] ?? null),
        index: index ?? 0,
        total: shown.length,
        isFirst: index === 0,
        isLast: index === last,
        start: open,
        next,
        back,
        close,
    };
}

export type EditorTourState<S extends TourStepLike = EditorTourStep> = ReturnType<typeof useEditorTour<S>>;
