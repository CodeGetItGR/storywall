'use client';

import { useEffect } from 'react';
import { useStore } from 'zustand';

import { useAuth } from '@/hooks/useAuth';
import type { TrialCopy } from '@/lib/invitationTrial/workingCopy';

// Signing in moves the invitation to the account, with the screen and everything typed on it left as they are.
export function useTrialClaim(copy: TrialCopy) {
    const { isAuthenticated, isBootstrapping } = useAuth();
    const unowned = useStore(copy.store, ({ id, owned }) => id !== null && !owned);

    useEffect(() => {
        // One that doesn't go through is asked again before publishing.
        if (unowned && isAuthenticated && !isBootstrapping) void copy.claim();
    }, [copy, isAuthenticated, isBootstrapping, unowned]);
}
