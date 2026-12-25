'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { appScrollTop, scrollAppTo } from '@/lib/scrollContainer';

// Playing the held opening from the Theme sheet. While it plays, edit mode shows the page as guests see it; then the
// host is back where they were, on the button they pressed.
export function useFeedOpeningPreview() {
    const [step, setStep] = useState<'off' | 'playing' | 'back'>('off');
    const from = useRef(0);

    const play = useCallback(() => {
        // A second tap, on the sheet as it leaves, would keep a place the page no longer has.
        if (step === 'playing') return;
        from.current = appScrollTop();
        setStep('playing');
    }, [step]);
    const stop = useCallback(() => setStep('back'), []);
    const settle = useCallback(() => setStep('off'), []);

    // Once edit mode's own page is drawn again, with its height.
    useLayoutEffect(() => {
        if (step === 'back') scrollAppTo(from.current);
    }, [step]);

    return { playing: step === 'playing', returned: step === 'back', play, stop, settle };
}
