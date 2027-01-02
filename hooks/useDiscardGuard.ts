'use client';

import { useCallback, useState } from 'react';

// Asks before closing a drawer throws away what was typed in it.
export function useDiscardGuard(hasChanges: boolean, onCloseAction: () => void) {
    const [isAsking, setIsAsking] = useState(false);

    // For the drawer's own ways to close: false holds it open and asks.
    const canClose = useCallback(() => {
        if (hasChanges) setIsAsking(true);
        return !hasChanges;
    }, [hasChanges]);
    const close = useCallback(() => {
        if (canClose()) onCloseAction();
    }, [canClose, onCloseAction]);
    const keep = useCallback(() => setIsAsking(false), []);
    const discard = useCallback(() => {
        setIsAsking(false);
        onCloseAction();
    }, [onCloseAction]);

    return { isAsking, canClose, close, keep, discard };
}
