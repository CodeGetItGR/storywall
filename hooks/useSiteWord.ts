import { type RefObject, useEffect, useState } from 'react';

import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';

const WORD_MS = 2600;
const FADE_MS = 350;

// The words of a line taking turns while the line is on screen. The first one stays when nothing should move.
export function useSiteWord(ref: RefObject<Element | null>, words: readonly string[]): { word: string; isLeaving: boolean } {
    const [index, setIndex] = useState(0);
    const [isLeaving, setIsLeaving] = useState(false);
    const isOnScreen = useSiteOnScreen(ref);
    const still = useSiteMotionStill();
    const isRunning = isOnScreen && !still;

    useEffect(() => {
        if (!isRunning) return;
        let fade: ReturnType<typeof setTimeout>;
        const turn = setInterval(() => {
            setIsLeaving(true);
            fade = setTimeout(() => {
                setIndex((current) => (current + 1) % words.length);
                setIsLeaving(false);
            }, FADE_MS);
        }, WORD_MS);
        return () => {
            clearInterval(turn);
            clearTimeout(fade);
            setIsLeaving(false);
        };
    }, [isRunning, words.length]);

    return { word: words[index], isLeaving };
}
