'use client';

import { type KeyboardEvent, useCallback, useRef, useState } from 'react';

import { useSiteTurns } from '@/hooks/useSiteTurns';
import { QR_DAY_SECONDS } from '@/lib/site/motion/qr';

const ARROWS: Record<string, 1 | -1> = { ArrowRight: 1, ArrowLeft: -1 };

// Which day shows. The next one comes when a day is over, until the visitor picks one.
export function useQrDay(count: number) {
    const sceneRef = useRef<HTMLDivElement>(null);
    const tabsRef = useRef<HTMLDivElement>(null);
    const [current, setCurrent] = useState(0);
    const [isPicked, setIsPicked] = useState(false);

    useSiteTurns({
        ref: sceneRef,
        seconds: QR_DAY_SECONDS,
        restartKey: current,
        enabled: !isPicked,
        onTurn: () => setCurrent((index) => (index + 1) % count),
    });

    const pick = useCallback((index: number) => {
        setIsPicked(true);
        setCurrent(index);
    }, []);

    const onTabKeyDown = useCallback(
        (event: KeyboardEvent) => {
            const by = ARROWS[event.key];
            if (!by) return;
            event.preventDefault();
            const next = (current + by + count) % count;
            pick(next);
            tabsRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
        },
        [count, current, pick],
    );

    return { sceneRef, tabsRef, current, pick, onTabKeyDown };
}
