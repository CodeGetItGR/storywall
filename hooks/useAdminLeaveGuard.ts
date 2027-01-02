'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning';
import { goToAdminHash, setLeaveGuard } from '@/lib/adminHashNavigation';
import { pushPageEntry } from '@/lib/overlayHistory';

// Asks before unsaved changes are lost: to another tab or section, with Back, or by closing the page.
// Leaving calls `dropAction`, which clears the changes, and then goes where the admin wanted.
export function useAdminLeaveGuard(hasChanges: boolean, dropAction: () => void) {
    const [wanted, setWanted] = useState<string | null>(null);
    const leavingTo = useRef<string | null>(null);
    useUnsavedChangesWarning(hasChanges);

    useEffect(() => {
        if (!hasChanges) {
            const hash = leavingTo.current;
            leavingTo.current = null;
            if (hash !== null) goToAdminHash(hash);
            return;
        }
        const here = window.location.hash;
        // Back has already changed the address by the time the page hears of it: put it back, then ask. Popstate comes
        // before hashchange, which the console's sections listen to, so they never see the other address.
        function handlePopState() {
            const next = window.location.hash;
            if (next === here) return;
            pushPageEntry(here);
            setWanted(next);
        }
        const removeGuard = setLeaveGuard((hash) => {
            setWanted(hash);
            return false;
        });
        window.addEventListener('popstate', handlePopState);
        return () => {
            removeGuard();
            window.removeEventListener('popstate', handlePopState);
        };
    }, [hasChanges]);

    const stay = useCallback(() => setWanted(null), []);
    const leave = useCallback(() => {
        leavingTo.current = wanted;
        setWanted(null);
        dropAction();
    }, [dropAction, wanted]);

    return { isAsking: wanted !== null, stay, leave };
}
