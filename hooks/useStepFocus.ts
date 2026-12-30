'use client';

import { useEffect, useRef } from 'react';

// Takes the reader to the top of a drawer's content when its step or its error changes: the button that was pressed
// is gone or disabled by then, and the news can be far above where they had scrolled.
export function useStepFocus(step: unknown, error: unknown) {
    const ref = useRef<HTMLDivElement>(null);
    const seen = useRef({ step, error });

    useEffect(() => {
        const isNews = seen.current.step !== step || (seen.current.error !== error && Boolean(error));
        seen.current = { step, error };
        if (!isNews || !ref.current) return;
        ref.current.focus({ preventScroll: true });
        ref.current.parentElement?.scrollTo?.({ top: 0 });
    }, [error, step]);

    return ref;
}
