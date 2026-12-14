'use client';

import { usePathname } from 'next/navigation';
import { useContext, useEffect, useRef, useState } from 'react';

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
    const enabled = Boolean(tiktokPixelId()) && consent?.ads === true;
    const userKey = user === undefined ? undefined : (user?.userId ?? 'signed-out');
    const [identifiedKey, setIdentifiedKey] = useState<string | null>(null);
    const ready = enabled && userKey !== undefined && identifiedKey === userKey;
    const revoked = useRef(false);
    const reportedOrderId = useRef<string | null>(null);
    const pathname = usePathname();

    // Start on the first grant; pass every later change of mind on.
    useEffect(() => {
        if (!consent) return;
        if (enabled) {
            if (revoked.current) grantTikTokPixelConsent();
            revoked.current = false;
            startTikTokPixel();
        } else if (window.ttq && !revoked.current) {
            revokeTikTokPixelConsent();
            revoked.current = true;
        }
    }, [consent, enabled]);

    useEffect(() => {
        if (!enabled || userKey === undefined) return;
        let cancelled = false;
        void identifyTikTokUser(user ?? null).then(() => {
            if (!cancelled) setIdentifiedKey(userKey);
        });
        return () => {
            cancelled = true;
        };
    }, [enabled, user, userKey]);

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
    const user = !auth || auth.isBootstrapping ? undefined : auth.user ? { userId: auth.user.userId, email: auth.user.email } : null;
    useTikTokPixel({ user, pageViews: false });
}
