'use client';

import { useReducedMotion } from 'framer-motion';
import { type MouseEvent, useCallback, useLayoutEffect, useRef, useState } from 'react';

import { useOverlayHistory } from '@/hooks/useOverlayHistory';
import { useWindowSize } from '@/hooks/useWindowSize';
import type { OpeningTap, Size } from '@/lib/openings/opening';
import { fadeAway } from '@/lib/openings/timeline';
import { scrollAppTo } from '@/lib/scrollContainer';

const SKIP_MS = 250;
const REDUCED_MS = 400;

type OpeningOverlayInput = {
    // Its dialog is on the screen.
    onUp?: () => void;
    // The guest opened or skipped it.
    onSeen?: () => void;
    // It is over: the page takes it away.
    onEnd: () => void;
};

// The full-screen layer around an opening: a tap opens it, Skip, Escape and Back leave it out, and it ends once.
export function useOpeningOverlay({ onUp, onSeen, onEnd }: OpeningOverlayInput) {
    const rootRef = useRef<HTMLDivElement | null>(null);
    // The dialog's portal mounts it after this component, so it is told by the element itself.
    const attachRoot = useCallback(
        (root: HTMLDivElement | null) => {
            rootRef.current = root;
            if (root) onUp?.();
        },
        [onUp],
    );
    const tapRef = useRef<HTMLButtonElement>(null);
    const screen = useWindowSize();
    const reduced = useReducedMotion();
    // Held from the tap on, so a phone's address bar coming or going doesn't redraw it while it moves.
    const [held, setHeld] = useState<{ size: Size; tap: OpeningTap } | null>(null);
    const [leaving, setLeaving] = useState(false);
    // Whether a key has been pressed: the focus on arrival alone shows no ring (openings.css).
    const [keys, setKeys] = useState(false);
    const onKeyDown = useCallback(() => setKeys(true), []);
    const over = useRef(false);

    // It opens onto the invitation's top, also after a reload further down.
    useLayoutEffect(() => scrollAppTo(0), []);

    const end = useCallback(() => {
        if (over.current) return;
        over.current = true;
        onEnd();
    }, [onEnd]);
    const leave = useCallback(
        (duration: number) => {
            setLeaving(true);
            fadeAway(rootRef.current, duration, end);
        },
        [end],
    );

    const open = useCallback(
        ({ detail, clientX, clientY }: MouseEvent) => {
            if (held || leaving) return;
            onSeen?.();
            if (reduced) {
                leave(REDUCED_MS);
                return;
            }
            // Enter and Space have no place on the screen: from the middle.
            setHeld({ size: screen, tap: detail > 0 ? { x: clientX, y: clientY } : { x: screen.width / 2, y: screen.height / 2 } });
        },
        [held, leave, leaving, onSeen, reduced, screen],
    );
    const skip = useCallback(() => {
        if (leaving) return;
        onSeen?.();
        leave(SKIP_MS);
    }, [leave, leaving, onSeen]);
    // The phone's Back does the same, and stays on the page. The overlay is taken away once it is over.
    useOverlayHistory(true, skip);
    // Escape.
    const onOpenChange = useCallback((next: boolean) => !next && skip(), [skip]);

    return {
        attachRoot,
        tapRef,
        size: held?.size ?? screen,
        tap: held?.tap ?? null,
        closed: !held && !leaving,
        keys,
        onKeyDown,
        open,
        skip,
        onOpenChange,
        end,
    };
}
