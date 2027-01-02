import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useTikTokClickTracking } from '@/hooks/useTikTokClickTracking';
import { writeConsent } from '@/lib/consent';
import { readTikTokClickIdCookie, TIKTOK_CLICK_ID_COOKIE } from '@/lib/tiktokClickId';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

beforeEach(() => vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', 'TT-TEST'));

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    document.cookie = `${TIKTOK_CLICK_ID_COOKIE}=; Max-Age=0; Path=/`;
    document.cookie = 'sw_consent=; Max-Age=0; Path=/';
    window.history.replaceState(null, '', '/');
});

describe('useTikTokClickTracking', () => {
    it('saves the click id only with consent to advertising', () => {
        window.history.replaceState(null, '', '/?ttclid=E.C.P.hook');

        writeConsent({ ads: false, analytics: true });
        renderHook(() => useTikTokClickTracking());
        expect(readTikTokClickIdCookie()).toBeNull();
        cleanup();

        writeConsent({ ads: true, analytics: false });
        renderHook(() => useTikTokClickTracking());
        expect(readTikTokClickIdCookie()).toBe('E.C.P.hook');
    });

    it('saves nothing where the pixel is not configured', () => {
        vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', '');
        window.history.replaceState(null, '', '/?ttclid=E.C.P.hook');
        writeConsent({ ads: true, analytics: false });
        renderHook(() => useTikTokClickTracking());
        expect(readTikTokClickIdCookie()).toBeNull();
    });
});
