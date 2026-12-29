import { type RefObject, useCallback } from 'react';

// One element for two refs: a callback that may hand back its own clean-up, and a plain one.
export function useSharedRef<T>(callback: (element: T | null) => void | (() => void), plainRef: RefObject<T | null>) {
    return useCallback(
        (element: T | null) => {
            plainRef.current = element;
            const cleanUp = callback(element);
            return () => {
                plainRef.current = null;
                cleanUp?.();
            };
        },
        [callback, plainRef],
    );
}
