'use client';

import { useEffect } from 'react';

import { useEditorTour } from '@/hooks/useEditorTour';
import { MODE_SWITCH_TIP_SEEN_KEY, MODE_SWITCH_TIP_STEPS, type ModeSwitchTipStep } from '@/lib/feedMode';

// The switch's one-time tip: it opens by itself the first time this browser shows the switch, and closes if the
// switch goes away while it is open.
export function useFeedModeSwitchTip(switchShown: boolean) {
    const tip = useEditorTour<ModeSwitchTipStep>({ autoStart: switchShown, steps: MODE_SWITCH_TIP_STEPS, seenKey: MODE_SWITCH_TIP_SEEN_KEY });
    const { isOpen, close } = tip;

    useEffect(() => {
        if (!switchShown && isOpen) close();
    }, [switchShown, isOpen, close]);

    return tip;
}

export type FeedModeSwitchTipState = ReturnType<typeof useFeedModeSwitchTip>;
