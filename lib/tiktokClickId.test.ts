import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { writeConsent } from '@/lib/consent';
import {
    checkoutAdTracking,
    currentTikTokClickArrival,
    readTikTokClickIdCookie,
    rememberTikTokClickArrival,
    TIKTOK_CLICK_ID_COOKIE,
    writeTikTokClickIdCookie,
} from '@/lib/tiktokClickId';

beforeEach(() => vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', 'TT-TEST'));

afterEach(() => {
    vi.unstubAllEnvs();
    document.cookie = `${TIKTOK_CLICK_ID_COOKIE}=; Max-Age=0; Path=/`;
    document.cookie = '_ttp=; Max-Age=0; Path=/';
    document.cookie = 'sw_consent=; Max-Age=0; Path=/';
});

describe('TikTok click id', () => {
    it('remembers the ttclid from the address', () => {
        rememberTikTokClickArrival('https://www.storywall.gr/?ttclid=E.C.P.abc&utm_source=tiktok');
        expect(currentTikTokClickArrival()).toBe('E.C.P.abc');
    });

    it('ignores an address without one, keeping the last click', () => {
        rememberTikTokClickArrival('https://www.storywall.gr/?ttclid=E.C.P.first');
        rememberTikTokClickArrival('https://www.storywall.gr/pricing');
        expect(currentTikTokClickArrival()).toBe('E.C.P.first');
    });

    it('ignores a value no click id could be', () => {
        rememberTikTokClickArrival('https://www.storywall.gr/?ttclid=E.C.P.ok');
        rememberTikTokClickArrival(`https://www.storywall.gr/?ttclid=${'x'.repeat(300)}`);
        expect(currentTikTokClickArrival()).toBe('E.C.P.ok');
    });

    it('round-trips through its cookie', () => {
        writeTikTokClickIdCookie('E.C.P.abc');
        expect(readTikTokClickIdCookie()).toBe('E.C.P.abc');
    });
});

describe('checkoutAdTracking', () => {
    it('is empty without consent to advertising', () => {
        writeConsent({ ads: false, analytics: true });
        document.cookie = '_ttp=ttp-1; Path=/';
        expect(checkoutAdTracking()).toEqual({});
    });

    it('is empty where the pixel is not configured, whatever the cookies hold', () => {
        vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', '');
        writeConsent({ ads: true, analytics: false });
        document.cookie = '_ttp=ttp-1; Path=/';
        writeTikTokClickIdCookie('E.C.P.abc');
        expect(checkoutAdTracking()).toEqual({});
    });

    it('is empty with consent but nothing to send', () => {
        writeConsent({ ads: true, analytics: false });
        expect(checkoutAdTracking()).toEqual({});
    });

    it('sends the cookie and the click id with consent', () => {
        writeConsent({ ads: true, analytics: false });
        document.cookie = '_ttp=ttp-1; Path=/';
        writeTikTokClickIdCookie('E.C.P.abc');
        expect(checkoutAdTracking()).toEqual({ adTracking: { ttp: 'ttp-1', ttclid: 'E.C.P.abc' } });
    });

    it('sends the cookie alone when there was no ad click', () => {
        writeConsent({ ads: true, analytics: false });
        document.cookie = '_ttp=ttp-1; Path=/';
        expect(checkoutAdTracking()).toEqual({ adTracking: { ttp: 'ttp-1', ttclid: null } });
    });
});
