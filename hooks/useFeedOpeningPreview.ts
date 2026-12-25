'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { appScrollTop, restoreAppScroll } from '@/lib/scrollContainer';

// Playing the held opening from the Theme sheet. It loads while the sheet and edit mode stay as they are; while it plays,
// edit mode shows the page as guests see it; then the host is back where they were, on the button they pressed.
export function useFeedOpeningPreview() {
    const [step, setStep] = useState<'off' | 'loading' | 'playing' | 'back'>('off');
    const from = useRef(0);
    const stopRestoring = useRef<() => void>(undefined);

    const play = useCallback(() => setStep((current) => (current === 'playing' ? current : 'loading')), []);
    // It can be shown: the place is kept right before the page changes.
    const show = useCallback(() => {
        stopRestoring.current?.();
        from.current = appScrollTop();
        setStep('playing');
    }, []);
    // One that never showed leaves the host where they are, the focus too.
    const stop = useCallback(() => setStep((current) => (current === 'playing' ? 'back' : 'off')), []);
    const settle = useCallback(() => setStep('off'), []);

    // Once edit mode's own page is drawn again, with its height.
    useLayoutEffect(() => {
        if (step === 'back') stopRestoring.current = restoreAppScroll(from.current);
    }, [step]);
    useEffect(() => () => stopRestoring.current?.(), []);

    return { loading: step === 'loading', playing: step === 'playing', returned: step === 'back', play, show, stop, settle };
}
