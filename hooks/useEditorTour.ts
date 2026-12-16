'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type { InvitationDocument } from '@/lib/invitation/document';
import {
    EDITOR_TOUR_DELAY_MS,
    type EditorTourPhotoTool,
    editorTourPhotoTools,
    editorTourSteps,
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

const NO_PHOTO_TOOLS: readonly EditorTourPhotoTool[] = [];

type UseEditorTourOptions = {
    autoStart?: boolean;
    // The open invitation: the photos step names its photo tools, and is left out when it has none.
    document?: Pick<InvitationDocument, 'sections'>;
};

// The editor tour's steps. It opens by itself the first time this browser opens the editor.
export function useEditorTour({ autoStart = true, document }: UseEditorTourOptions = {}) {
    const [index, setIndex] = useState<number | null>(null);
    const sections = document?.sections;
    const photoTools = useMemo(() => (sections ? editorTourPhotoTools({ sections }) : NO_PHOTO_TOOLS), [sections]);
    const steps = useMemo(() => editorTourSteps(photoTools), [photoTools]);
    const last = steps.length - 1;

    useEffect(() => {
        if (!autoStart || hasSeenEditorTour(browserStorage())) return;
        // Marked once it shows, so a refresh after that doesn't bring it back.
        const timer = setTimeout(() => {
            markEditorTourSeen(browserStorage());
            setIndex(0);
        }, EDITOR_TOUR_DELAY_MS);
        return () => clearTimeout(timer);
    }, [autoStart]);

    const start = useCallback(() => {
        markEditorTourSeen(browserStorage());
        setIndex(0);
    }, []);
    const next = useCallback(() => setIndex((current) => (current === null || current >= last ? null : current + 1)), [last]);
    const back = useCallback(() => setIndex((current) => (current === null ? null : Math.max(0, current - 1))), []);
    const close = useCallback(() => setIndex(null), []);

    return {
        isOpen: index !== null,
        step: index === null ? null : (steps[index] ?? null),
        index: index ?? 0,
        total: steps.length,
        isFirst: index === 0,
        isLast: index === last,
        photoTools,
        start,
        next,
        back,
        close,
    };
}

export type EditorTourState = ReturnType<typeof useEditorTour>;
