'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { useCookieConsent } from '@/hooks/useCookieConsent';
import { currentTikTokClickArrival, readTikTokClickIdCookie, rememberTikTokClickArrival, writeTikTokClickIdCookie } from '@/lib/tiktokClickId';
import { tiktokPixelId } from '@/lib/tiktokPixel';

// Notes a TikTok ad's click id in the address, and saves it once ads consent allows.
export function useTikTokClickTracking() {
    const pathname = usePathname();
    const { consent } = useCookieConsent();
    const ads = consent?.ads === true && Boolean(tiktokPixelId());

    useEffect(() => {
        rememberTikTokClickArrival(window.location.href);
    }, [pathname]);

    useEffect(() => {
        if (!ads) return;
        const arrival = currentTikTokClickArrival();
        if (arrival && arrival !== readTikTokClickIdCookie()) writeTikTokClickIdCookie(arrival);
    }, [ads, pathname]);
}
