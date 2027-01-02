import type { AdTrackingDto } from '@/lib/api/types';
import { readConsent } from '@/lib/consent';
import { tiktokPixelId } from '@/lib/tiktokPixel';

// The click id TikTok adds to an ad's link (KAN-331), kept so guestwall-be can tell TikTok which ad
// a purchase came from. Written only with ads consent, and sent only while that consent holds.
// Cleared with the other ad cookies when consent is withdrawn (lib/consent.ts).

export const TIKTOK_CLICK_ID_COOKIE = 'sw_ttclid';
// TikTok's own browser cookie, set by its script once it loads.
const TIKTOK_BROWSER_COOKIE = '_ttp';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
// Matches the server's cap (OrderAdMatchRecorder): anything longer is not a real value.
const MAX_LENGTH = 255;

// This visit's click id, until consent allows the cookie. Module memory: gone on the next full page load.
let arrival: string | null = null;

function cleanValue(value: string | null | undefined): string | null {
    const trimmed = value?.trim();
    if (!trimmed || trimmed.length > MAX_LENGTH || /[\u0000-\u001f\u007f]/.test(trimmed)) return null;
    return trimmed;
}

export function rememberTikTokClickArrival(href: string): void {
    try {
        const clickId = cleanValue(new URL(href).searchParams.get('ttclid'));
        if (clickId) arrival = clickId;
    } catch {
        // Not a URL: nothing to remember.
    }
}

export function currentTikTokClickArrival(): string | null {
    return arrival;
}

function readCookie(name: string): string | null {
    const prefix = `${name}=`;
    const match = document.cookie.split('; ').find((part) => part.startsWith(prefix));
    if (!match) return null;
    try {
        return cleanValue(decodeURIComponent(match.slice(prefix.length)));
    } catch {
        return null;
    }
}

export function writeTikTokClickIdCookie(clickId: string): void {
    try {
        const secure = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = `${TIKTOK_CLICK_ID_COOKIE}=${encodeURIComponent(clickId)}; Max-Age=${MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
    } catch {
        // Blocked cookies: nothing is kept.
    }
}

export function readTikTokClickIdCookie(): string | null {
    return readCookie(TIKTOK_CLICK_ID_COOKIE);
}

// Spread into a checkout body next to checkoutAttribution(). Present only with ads consent: the
// server reads its presence as that consent. Empty where the pixel is not configured, so a backend
// that does not know the field yet is never sent it.
export function checkoutAdTracking(): { adTracking?: AdTrackingDto } {
    if (!tiktokPixelId() || readConsent()?.ads !== true) return {};
    const ttp = readCookie(TIKTOK_BROWSER_COOKIE);
    const ttclid = readTikTokClickIdCookie();
    return ttp || ttclid ? { adTracking: { ttp, ttclid } } : {};
}
