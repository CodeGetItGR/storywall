'use client';

import { usePathname } from 'next/navigation';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';

import { useCookieConsent } from '@/hooks/useCookieConsent';
import {
    grantTikTokPixelConsent,
    identifyTikTokUser,
    revokeTikTokPixelConsent,
    startTikTokPixel,
    type TikTokOrder,
    tiktokPixelId,
    type TikTokUser,
    trackTikTokPageview,
    trackTikTokPurchase,
} from '@/lib/tiktokPixel';
import { isTryDesignPath } from '@/lib/tryDesignAddress';
import { AuthContext } from '@/providers/AuthProvider';

export type TikTokPixelOptions = {
    // The signed-in visitor, for TikTok to match. undefined while it is still loading, so the pixel
    // waits rather than sending events without it. null when signed out.
    user: TikTokUser | null | undefined;
    // The paid order to report as a purchase, once known.
    purchase?: TikTokOrder | null;
    // Off on checkout screens, which load the pixel only to send InitiateCheckout.
    pageViews?: boolean;
};

// Whether the pixel is running and has identified the visitor. It needs an id for this deployment
// and consent to advertising; once loaded, the script stays until the next full page load.
export function useTikTokPixel({ user, purchase = null, pageViews = true }: TikTokPixelOptions): boolean {
    const { consent } = useCookieConsent();
    const pathname = usePathname();
    // Never while someone designs without an account, sign-up and payment included (/try).
    const isOff = isTryDesignPath(pathname ?? '');
    const enabled = !isOff && Boolean(tiktokPixelId()) && consent?.ads === true;
    const userKey = user === undefined ? undefined : (user?.userId ?? 'signed-out');
    const userEmail = user?.email ?? null;
    const [identifiedKey, setIdentifiedKey] = useState<string | null>(null);
    const ready = enabled && userKey !== undefined && identifiedKey === userKey;
    const revoked = useRef(false);
    const reportedOrderId = useRef<string | null>(null);

    // Start on the first grant; pass every later change of mind on.
    useEffect(() => {
        if (!consent || isOff) return;
        if (enabled) {
            if (revoked.current) grantTikTokPixelConsent();
            revoked.current = false;
            startTikTokPixel();
        } else if (window.ttq && !revoked.current) {
            revokeTikTokPixelConsent();
            revoked.current = true;
        }
    }, [consent, enabled, isOff]);

    useEffect(() => {
        if (!enabled || userKey === undefined) return;
        let cancelled = false;
        // Primitives, not the user object, so a parent that rebuilds it each render does not rerun this.
        const identity = userKey === 'signed-out' ? null : { userId: userKey, email: userEmail };
        void identifyTikTokUser(identity).then(() => {
            if (!cancelled) setIdentifiedKey(userKey);
        });
        return () => {
            cancelled = true;
        };
    }, [enabled, userKey, userEmail]);

    // One page view per path.
    useEffect(() => {
        if (ready && pageViews) trackTikTokPageview();
    }, [ready, pageViews, pathname]);

    useEffect(() => {
        if (!ready || !purchase || reportedOrderId.current === purchase.id) return;
        reportedOrderId.current = purchase.id;
        trackTikTokPurchase(purchase);
    }, [purchase, ready]);

    return ready;
}

// Checkout screens: loads the pixel and identifies the host ahead of InitiateCheckout, which fires
// just before the browser leaves for the payment page. Reads the session without requiring an
// AuthProvider, so the billing hooks keep working in tests that render them bare.
export function useTikTokCheckoutPixel(): void {
    const auth = useContext(AuthContext);
    const user = useTikTokUser(auth ? { user: auth.user, isBootstrapping: auth.isBootstrapping } : { user: null, isBootstrapping: true });
    useTikTokPixel({ user, pageViews: false });
}

// The visitor in the shape the pixel wants, stable between renders while the session is unchanged.
export function useTikTokUser({ user, isBootstrapping }: { user: { userId: string; email: string | null } | null; isBootstrapping: boolean }) {
    const userId = user?.userId ?? null;
    const email = user?.email ?? null;
    return useMemo<TikTokUser | null | undefined>(
        () => (isBootstrapping ? undefined : userId ? { userId, email } : null),
        [isBootstrapping, userId, email],
    );
}
