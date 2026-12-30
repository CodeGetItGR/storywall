import type { RefObject } from 'react';

import { useRotatingWord } from '@/hooks/useRotatingWord';
import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';

// The words of a line taking turns while the line is on screen. The first one stays when nothing should move.
export function useSiteWord(ref: RefObject<Element | null>, words: readonly string[]): { word: string; isLeaving: boolean } {
    const isOnScreen = useSiteOnScreen(ref);
    const still = useSiteMotionStill();
    return useRotatingWord(words, isOnScreen && !still);
}
