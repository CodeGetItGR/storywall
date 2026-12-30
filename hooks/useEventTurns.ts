import { useCallback, useEffect, useRef, useState } from 'react';

import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';

type Turn = {
    isPicked: boolean;
    // The one that slides out while the next one comes in. Null after a pick: then they just change.
    leaving: number | null;
    shown: number;
};

// Which of `count` events shows. They take turns of `seconds` while they are on screen, until the visitor picks one.
export function useEventTurns({ count, seconds }: { count: number; seconds: number }) {
    const ref = useRef<HTMLDivElement>(null);
    const [turn, setTurn] = useState<Turn>({ isPicked: false, leaving: null, shown: 0 });
    const isOnScreen = useSiteOnScreen(ref);
    const still = useSiteMotionStill();
    const isPlaying = isOnScreen && !still && !turn.isPicked;

    useEffect(() => {
        if (!isPlaying) return;
        const timer = setInterval(
            () => setTurn(({ shown }) => ({ isPicked: false, leaving: shown, shown: (shown + 1) % count })),
            seconds * 1000,
        );
        return () => clearInterval(timer);
    }, [count, isPlaying, seconds]);

    const pick = useCallback((shown: number) => setTurn({ isPicked: true, leaving: null, shown }), []);
    const step = useCallback(
        (by: -1 | 0 | 1) => {
            if (by === 0) return;
            setTurn(({ shown }) => ({ isPicked: true, leaving: null, shown: (shown + by + count) % count }));
        },
        [count],
    );

    return { ...turn, isPlaying, pick, ref, step };
}
