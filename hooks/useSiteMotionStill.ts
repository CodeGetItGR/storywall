'use client';

import { useReducedMotion } from 'framer-motion';

import { useIsHydrated } from '@/hooks/useIsHydrated';
import { useLandingMotion } from '@/providers/LandingMotionProvider';

// Whether the page's pieces stand in their finished state: in the server's HTML, with reduced motion, or while the
// visitor has paused the page.
export function useSiteMotionStill(): boolean {
    const isHydrated = useIsHydrated();
    const reduceMotion = useReducedMotion();
    const { paused } = useLandingMotion();
    return !isHydrated || Boolean(reduceMotion) || paused;
}
