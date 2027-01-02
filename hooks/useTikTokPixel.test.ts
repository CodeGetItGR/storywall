import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCookieConsent } from '@/hooks/useCookieConsent';
import { type TikTokPixelOptions, useTikTokPixel } from '@/hooks/useTikTokPixel';
import { writeConsent } from '@/lib/consent';
import type { TikTokOrder } from '@/lib/tiktokPixel';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

const ORDER: TikTokOrder = { id: 'order-1', kind: 'ACTIVATION', amountMinor: 4900, currency: 'EUR' };
const ADS_ONLY = { ads: true, analytics: false };
const ANALYTICS_ONLY = { ads: false, analytics: true };

function commands(name: string, event?: string) {
    const queued = Array.from((window.ttq ?? []) as unknown[]).filter(Array.isArray) as unknown[][];
    return queued.filter(([command, action]) => command === name && (event === undefined || action === event));
}

function renderPixel(initialProps: TikTokPixelOptions) {
    return renderHook((props: TikTokPixelOptions) => useTikTokPixel(props), { initialProps });
}

beforeEach(() => vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', 'TT-TEST'));

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    delete window.ttq;
    delete window.TiktokAnalyticsObject;
    pathname = '/';
    document.cookie = 'sw_consent=; Max-Age=0; Path=/';
});

describe('useTikTokPixel', () => {
    it('loads nothing without consent to advertising', () => {
        writeConsent(ANALYTICS_ONLY);
        const { result } = renderPixel({ user: null });
        expect(result.current).toBe(false);
        expect(window.ttq).toBeUndefined();
    });

    it('sends one page view per path', async () => {
        writeConsent(ADS_ONLY);
        const { result, rerender } = renderPixel({ user: null });
        await waitFor(() => expect(result.current).toBe(true));
        expect(commands('page')).toHaveLength(1);

        rerender({ user: null });
        expect(commands('page')).toHaveLength(1);

        pathname = '/pricing';
        rerender({ user: null });
        expect(commands('page')).toHaveLength(2);
    });

    it.each(['/try', '/try/t-1'])('is off while someone designs without an account: %s', async (path) => {
        writeConsent(ADS_ONLY);
        pathname = path;
        const { result } = renderPixel({ user: null });
        await act(async () => {});
        expect(result.current).toBe(false);
        expect(window.ttq).toBeUndefined();
    });

    it('sends no page views on checkout screens', async () => {
        writeConsent(ADS_ONLY);
        const { result } = renderPixel({ user: null, pageViews: false });
        await waitFor(() => expect(result.current).toBe(true));
        expect(commands('page')).toHaveLength(0);
    });

    it('waits for the signed-in user before anything is sent', async () => {
        writeConsent(ADS_ONLY);
        const { result, rerender } = renderPixel({ user: undefined, purchase: ORDER });
        expect(result.current).toBe(false);
        expect(commands('track')).toHaveLength(0);

        rerender({ user: { userId: 'user-1', email: 'host@example.com' }, purchase: ORDER });
        await waitFor(() => expect(commands('track', 'Purchase')).toHaveLength(1));
        const names = (Array.from(window.ttq as unknown[]) as unknown[][]).map(([command]) => command);
        expect(names.indexOf('identify')).toBeLessThan(names.indexOf('track'));
    });

    it('identifies once when the user object is rebuilt on every render', async () => {
        writeConsent(ADS_ONLY);
        const { result, rerender } = renderPixel({ user: { userId: 'user-1', email: 'host@example.com' } });
        await waitFor(() => expect(result.current).toBe(true));

        rerender({ user: { userId: 'user-1', email: 'host@example.com' } });
        rerender({ user: { userId: 'user-1', email: 'host@example.com' } });

        expect(commands('identify')).toHaveLength(1);
    });

    it('reports a purchase once', async () => {
        writeConsent(ADS_ONLY);
        const { rerender } = renderPixel({ user: null, purchase: ORDER });
        await waitFor(() => expect(commands('track', 'Purchase')).toHaveLength(1));
        rerender({ user: null, purchase: { ...ORDER } });
        expect(commands('track', 'Purchase')).toHaveLength(1);
    });

    it('revokes and grants again as the visitor changes their mind', async () => {
        writeConsent(ADS_ONLY);
        const { result } = renderHook(() => ({ ready: useTikTokPixel({ user: null }), consent: useCookieConsent() }));
        await waitFor(() => expect(result.current.ready).toBe(true));

        act(() => result.current.consent.save(ANALYTICS_ONLY));
        expect(result.current.ready).toBe(false);
        expect(commands('revokeConsent')).toHaveLength(1);

        act(() => result.current.consent.save(ADS_ONLY));
        expect(commands('grantConsent')).toHaveLength(2);
    });
});
