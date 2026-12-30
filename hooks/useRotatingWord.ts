'use client';

import { useEffect, useState } from 'react';

const WORD_MS = 2600;
const FADE_MS = 350;

// One word at a time, each fading out before the next. isRunning off: the word stays.
export function useRotatingWord(words: readonly string[], isRunning: boolean) {
    const [index, setIndex] = useState(0);
    const [isFading, setIsFading] = useState(false);
    const count = words.length;

    useEffect(() => {
        if (!isRunning) return;
        let fade: ReturnType<typeof setTimeout> | undefined;
        const timer = setInterval(() => {
            setIsFading(true);
            fade = setTimeout(() => {
                setIsFading(false);
                setIndex((current) => (current + 1) % count);
            }, FADE_MS);
        }, WORD_MS);
        return () => {
            clearInterval(timer);
            clearTimeout(fade);
            setIsFading(false);
        };
    }, [count, isRunning]);

    return { word: words[index], isLeaving: isFading && isRunning };
}
