'use client';

import { useEffect, useState } from 'react';

// True once `on` has held for a moment: a spinner for what is ready at once would only flash.
export function useAfterDelay(on: boolean, ms: number): boolean {
    const [late, setLate] = useState(false);
    if (late && !on) setLate(false);

    useEffect(() => {
        if (!on) return;
        const timer = setTimeout(() => setLate(true), ms);
        return () => clearTimeout(timer);
    }, [on, ms]);

    return on && late;
}
