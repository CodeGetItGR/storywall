'use client';

import { useEffectEvent, useLayoutEffect, useRef } from 'react';

import type { OpeningProps } from '@/lib/openings/opening';
import { holdTimeline, playTimeline, type Timeline } from '@/lib/openings/timeline';

// Plays an opening's movement on its root, once the guest has tapped. The size and the tap never change while it plays
// (OpeningOverlay holds them), so it starts once.
export function useOpeningTimeline({ tap, at, onEnd }: Pick<OpeningProps, 'tap' | 'at' | 'onEnd'>, timeline: () => Timeline) {
    const ref = useRef<HTMLDivElement>(null);
    const start = useEffectEvent((root: HTMLElement) => {
        if (at === undefined) return playTimeline(root, timeline(), onEnd);
        holdTimeline(root, timeline(), at);
        return undefined;
    });
    const opening = tap !== null;

    useLayoutEffect(() => {
        if (opening && ref.current) return start(ref.current);
    }, [opening]);

    return ref;
}
