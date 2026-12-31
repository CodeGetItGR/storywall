import { createHash } from 'node:crypto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CheckoutResponseDto } from '@/lib/api/types';
import { writeConsent } from '@/lib/consent';
import {
    identifyTikTokUser,
    revokeTikTokPixelConsent,
    sha256Hex,
    startTikTokPixel,
    TIKTOK_PIXEL_SCRIPT_URL,
    trackTikTokCompleteRegistration,
    trackTikTokInitiateCheckout,
    trackTikTokPurchase,
} from '@/lib/tiktokPixel';

const sha = (value: string) => createHash('sha256').update(value).digest('hex');

// The commands queued for TikTok's script, which never loads in tests.
function queued(): unknown[][] {
    return Array.from((window.ttq ?? []) as unknown[]).filter(Array.isArray) as unknown[][];
}

function commands(name: string) {
    return queued().filter(([command]) => command === name);
}

beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', 'TT-TEST');
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    delete window.ttq;
    delete window.TiktokAnalyticsObject;
    document.head.querySelectorAll('script[src^="https://analytics.tiktok.com"]').forEach((script) => script.remove());
    document.cookie = 'sw_consent=; Max-Age=0; Path=/';
    window.history.replaceState(null, '', '/');
});

describe('startTikTokPixel', () => {
    it.each(['/try', '/try/t-1'])('loads and sends nothing on %s, sign-up and payment included', async (path) => {
        writeConsent({ ads: true, analytics: true });
        window.history.replaceState(null, '', path);
        const breakdown = { kind: 'ACTIVATION', totalMinor: 100, currency: 'EUR' };

        expect(startTikTokPixel()).toBe(false);
        await trackTikTokCompleteRegistration({ userId: 'user-1', email: 'a@example.com' });
        expect(trackTikTokInitiateCheckout({ orderId: 'order-1', breakdown } as unknown as CheckoutResponseDto)).toBe(false);
        expect(window.ttq).toBeUndefined();
    });

    it('sends nothing on /try when an earlier page loaded it', async () => {
        writeConsent({ ads: true, analytics: true });
        startTikTokPixel();
        const before = queued().length;
        window.history.replaceState(null, '', '/try/t-1');
        await trackTikTokCompleteRegistration({ userId: 'user-1', email: null });
        expect(queued()).toHaveLength(before);
    });

    it('loads nothing without consent to advertising', () => {
        writeConsent({ ads: false, analytics: true });
        expect(startTikTokPixel()).toBe(false);
        expect(window.ttq).toBeUndefined();
    });

    it('loads nothing without a pixel id', () => {
        vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', '');
        writeConsent({ ads: true, analytics: false });
        expect(startTikTokPixel()).toBe(false);
        expect(window.ttq).toBeUndefined();
    });

    it('grants consent and loads the pixel once', () => {
        writeConsent({ ads: true, analytics: false });

        expect(startTikTokPixel()).toBe(true);
        expect(startTikTokPixel()).toBe(true);

        expect(commands('grantConsent')).toHaveLength(1);
        expect(window.ttq?._i['TT-TEST']).toBeDefined();
        // Filtered in code: jsdom's selector engine does not match a src containing "&".
        const scripts = Array.from(document.head.querySelectorAll('script')).filter(
            (script) => script.src === `${TIKTOK_PIXEL_SCRIPT_URL}?sdkid=TT-TEST&lib=ttq`,
        );
        expect(scripts).toHaveLength(1);
        // No automatic page view: those are sent by hand.
        expect(commands('page')).toHaveLength(0);
    });

    it('revokes once the visitor changes their mind', () => {
        writeConsent({ ads: true, analytics: false });
        startTikTokPixel();
        revokeTikTokPixelConsent();
        expect(commands('revokeConsent')).toHaveLength(1);
    });
});

describe('identify', () => {
    it('hashes the trimmed, lowercased email and the user id', async () => {
        writeConsent({ ads: true, analytics: false });
        startTikTokPixel();

        await identifyTikTokUser({ userId: 'user-1', email: ' Host@Example.com ' });

        expect(commands('identify')).toEqual([['identify', { email: sha('host@example.com'), external_id: sha('user-1') }]]);
    });

    it('identifies the same user once', async () => {
        writeConsent({ ads: true, analytics: false });
        startTikTokPixel();

        await identifyTikTokUser({ userId: 'user-1', email: null });
        await identifyTikTokUser({ userId: 'user-1', email: null });

        expect(commands('identify')).toEqual([['identify', { external_id: sha('user-1') }]]);
    });

    it('identifies once when two callers ask at the same time, and both wait for it', async () => {
        writeConsent({ ads: true, analytics: false });
        startTikTokPixel();
        const user = { userId: 'user-1', email: 'a@example.com' };

        const first = identifyTikTokUser(user);
        const second = identifyTikTokUser(user);
        expect(commands('identify')).toHaveLength(0);
        await second;
        expect(commands('identify')).toHaveLength(1);
        await first;
        expect(commands('identify')).toHaveLength(1);
    });

    it('queues an event sent after identify finishes behind the identify', async () => {
        writeConsent({ ads: true, analytics: false });
        startTikTokPixel();
        const user = { userId: 'user-1', email: null };

        void identifyTikTokUser(user);
        await identifyTikTokUser(user);
        trackTikTokPurchase({ id: 'order-1', kind: 'ACTIVATION', amountMinor: 100, currency: 'EUR' });

        const names = queued().map(([command]) => command);
        expect(names.indexOf('identify')).toBeLessThan(names.indexOf('track'));
    });

    it('never rejects when hashing fails', async () => {
        writeConsent({ ads: true, analytics: false });
        startTikTokPixel();
        vi.spyOn(globalThis.crypto.subtle, 'digest').mockRejectedValue(new Error('no digest'));

        await expect(identifyTikTokUser({ userId: 'user-1', email: 'a@example.com' })).resolves.toBeUndefined();
        await expect(trackTikTokCompleteRegistration({ userId: 'user-2', email: null })).resolves.toBeUndefined();
        vi.restoreAllMocks();
    });

    it('reports whether the checkout start was queued', () => {
        const checkout = {
            orderId: 'order-3',
            redirectUrl: 'https://checkout.stripe.com/x',
            breakdown: { kind: 'EXTENSION', totalMinor: 1500, currency: 'EUR' },
        } as CheckoutResponseDto;
        writeConsent({ ads: false, analytics: false });
        expect(trackTikTokInitiateCheckout(checkout)).toBe(false);
        writeConsent({ ads: true, analytics: false });
        expect(trackTikTokInitiateCheckout(checkout)).toBe(true);
    });

    it('sha256Hex matches Node', async () => {
        expect(await sha256Hex('abc')).toBe(sha('abc'));
    });
});

describe('events', () => {
    beforeEach(() => writeConsent({ ads: true, analytics: false }));

    it('reports a purchase with its order id as the event id', () => {
        trackTikTokPurchase({ id: 'order-1', kind: 'ACTIVATION', amountMinor: 4900, currency: 'EUR' });

        expect(commands('track')).toEqual([
            [
                'track',
                'Purchase',
                { value: 49, currency: 'EUR', contents: [{ content_id: 'ACTIVATION', content_type: 'product', content_name: 'ACTIVATION' }] },
                { event_id: 'order-1' },
            ],
        ]);
    });

    it('reports a purchase another host paid without a value', () => {
        trackTikTokPurchase({ id: 'order-2', kind: 'UPGRADE', amountMinor: null, currency: null });

        expect(commands('track')[0][2]).toEqual({ contents: [{ content_id: 'UPGRADE', content_type: 'product', content_name: 'UPGRADE' }] });
    });

    it('reports a checkout start from the checkout response', () => {
        trackTikTokInitiateCheckout({
            orderId: 'order-3',
            redirectUrl: 'https://checkout.stripe.com/x',
            breakdown: { kind: 'EXTENSION', totalMinor: 1500, currency: 'EUR' },
        } as CheckoutResponseDto);

        expect(commands('track')).toEqual([
            [
                'track',
                'InitiateCheckout',
                { value: 15, currency: 'EUR', contents: [{ content_id: 'EXTENSION', content_type: 'product', content_name: 'EXTENSION' }] },
                { event_id: 'order-3' },
            ],
        ]);
    });

    it('reports a sign-up after identifying the new account', async () => {
        await trackTikTokCompleteRegistration({ userId: 'user-9', email: 'new@example.com' });

        const names = queued().map(([command]) => command);
        expect(names.indexOf('identify')).toBeLessThan(names.indexOf('track'));
        expect(commands('track')).toEqual([['track', 'CompleteRegistration', {}]]);
    });

    it('sends nothing without consent', async () => {
        writeConsent({ ads: false, analytics: false });

        trackTikTokPurchase({ id: 'order-1', kind: 'ACTIVATION', amountMinor: 4900, currency: 'EUR' });
        await trackTikTokCompleteRegistration({ userId: 'user-9', email: null });

        expect(window.ttq).toBeUndefined();
    });
});
