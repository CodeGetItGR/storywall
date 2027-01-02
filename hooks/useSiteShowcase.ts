'use client';

import { type MouseEvent, useCallback, useEffect, useRef, useState } from 'react';

import { useSiteMotionStill } from '@/hooks/useSiteMotionStill';
import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';
import { useSiteSelection } from '@/hooks/useSiteSelection';
import { firstShowcasePick, nextShowcasePick, type ShowcaseOccasion, type ShowcasePick } from '@/lib/site/showcase';

const AUTO_STEP_MS = 3800;

export const SHOWCASE_DEVICES = ['phone', 'tablet', 'laptop'] as const;
export type ShowcaseDevice = (typeof SHOWCASE_DEVICES)[number];

// What the showcase shows, from the page's event type on. It changes by itself while it is on screen, until the visitor picks something.
export function useSiteShowcase(occasions: readonly ShowcaseOccasion[]) {
    const stageRef = useRef<HTMLDivElement>(null);
    const { eventType } = useSiteSelection();
    const [{ pick }, setTurn] = useState<{ pick: ShowcasePick; seen: number[] }>(() => ({ pick: firstShowcasePick(occasions, eventType), seen: [] }));
    const [device, setDevice] = useState<ShowcaseDevice>('phone');
    const [hasPicked, setHasPicked] = useState(false);
    const isOnScreen = useSiteOnScreen(stageRef);
    const still = useSiteMotionStill();
    const isPlaying = !hasPicked && isOnScreen && !still;

    useEffect(() => {
        if (!isPlaying) return;
        const timer = setInterval(() => setTurn(({ pick: shown, seen }) => nextShowcasePick(occasions, shown, seen)), AUTO_STEP_MS);
        return () => clearInterval(timer);
    }, [isPlaying, occasions]);

    const handlePick = useCallback((next: ShowcasePick) => {
        setHasPicked(true);
        setTurn({ pick: next, seen: [] });
    }, []);
    const handleOccasionClick = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => handlePick({ occasion: Number(event.currentTarget.dataset.index), theme: 0 }),
        [handlePick],
    );
    const handleThemeClick = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => handlePick({ occasion: pick.occasion, theme: Number(event.currentTarget.dataset.index) }),
        [handlePick, pick.occasion],
    );
    const handleDeviceClick = useCallback((event: MouseEvent<HTMLButtonElement>) => {
        setHasPicked(true);
        setDevice(event.currentTarget.dataset.device as ShowcaseDevice);
    }, []);
    const stopPlaying = useCallback(() => setHasPicked(true), []);

    const occasion = occasions[pick.occasion];
    return {
        stageRef,
        device,
        occasion,
        occasionIndex: pick.occasion,
        theme: occasion.themes[pick.theme],
        themeIndex: pick.theme,
        handleOccasionClick,
        handleThemeClick,
        handleDeviceClick,
        stopPlaying,
    };
}
