'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { useSavedFirst } from '@/hooks/useSavedFirst';
import type { VisitorTrial } from '@/hooks/useVisitorTrial';
import { routes } from '@/lib/routes';

// Takes a visitor to sign in or make an account and back to their invitation, which moves to the account by itself
// (useTrialClaim). null when signed in, and where the browser can't keep the invitation: leaving the page would lose it.
export function useSaveToAccount({ id, remembered, flush }: Pick<VisitorTrial, 'id' | 'remembered' | 'flush'>, onRefused?: () => void) {
    const router = useRouter();
    const { isAuthenticated } = useAuth();
    const [isAsked, setIsAsked] = useState(false);
    const ask = useCallback(() => setIsAsked(true), []);
    const { run, waiting } = useSavedFirst(flush, ask, onRefused);

    useEffect(() => {
        // One saved for the first time by this has its id, and whether the browser kept it, a render later.
        if (!isAsked || !id) return;
        if (remembered) router.push(routes.auth.login({ next: routes.tryTrial(id) }));
        // eslint-disable-next-line react-hooks/set-state-in-effect -- asked once: coming back to this page must not leave it again.
        setIsAsked(false);
    }, [id, isAsked, remembered, router]);

    return isAuthenticated || !remembered ? null : { save: run, waiting };
}

export type SaveToAccount = NonNullable<ReturnType<typeof useSaveToAccount>>;
