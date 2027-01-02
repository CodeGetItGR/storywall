'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useSiteTurns } from '@/hooks/useSiteTurns';
import { QR_CARDS_SECONDS } from '@/lib/site/motion/qr';

// How long the old design stays under the new one while that wipes over it.
const WIPE_MS = 800;
// A picked design stays for one round more than the others.
const ROUNDS_HELD = 1;

// Which table card shows. `turn` counts the changes, so the phone beside the cards scans again with each one.
export function useQrCards(count: number) {
    const sceneRef = useRef<HTMLDivElement>(null);
    const roundsHeld = useRef(0);
    const [{ current, previous, turn }, setShown] = useState<{ current: number; previous: number | null; turn: number }>({
        current: 0,
        previous: null,
        turn: 0,
    });

    const show = useCallback(
        (target: (current: number) => number) =>
            setShown((shown) => {
                const next = (target(shown.current) + count) % count;
                return next === shown.current ? shown : { current: next, previous: shown.current, turn: shown.turn + 1 };
            }),
        [count],
    );

    useEffect(() => {
        if (previous === null) return;
        const timer = window.setTimeout(() => setShown((shown) => ({ ...shown, previous: null })), WIPE_MS);
        return () => window.clearTimeout(timer);
    }, [previous, turn]);

    useSiteTurns({
        ref: sceneRef,
        seconds: QR_CARDS_SECONDS,
        restartKey: turn,
        onTurn: () => {
            if (roundsHeld.current > 0) roundsHeld.current -= 1;
            else show((index) => index + 1);
        },
    });

    const pick = useCallback(
        (index: number) => {
            roundsHeld.current = ROUNDS_HELD;
            show(() => index);
        },
        [show],
    );
    const step = useCallback(
        (by: 1 | -1) => {
            roundsHeld.current = ROUNDS_HELD;
            show((index) => index + by);
        },
        [show],
    );

    return { sceneRef, current, previous, turn, pick, step };
}
