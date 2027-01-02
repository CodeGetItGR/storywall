'use client';

import { useCallback, useState } from 'react';

// What a button does only once everything is saved. flush: false when not everything is; onRefused then, where the screen
// itself doesn't say so.
export function useSavedFirst(flush: () => Promise<boolean>, onSaved: () => void, onRefused?: () => void) {
    const [waiting, setWaiting] = useState(false);
    const run = useCallback(async () => {
        setWaiting(true);
        try {
            if (await flush()) onSaved();
            else onRefused?.();
        } finally {
            setWaiting(false);
        }
    }, [flush, onRefused, onSaved]);

    return { run, waiting };
}
