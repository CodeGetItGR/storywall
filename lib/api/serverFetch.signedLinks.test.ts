import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { serverPublicCachedGet, serverPublicCachedGetOrNull, serverPublicConfigGet, SIGNED_LINK_WINDOW_SECONDS } from '@/lib/api/serverFetch';

vi.mock('server-only', () => ({}));
vi.mock('@/i18n/serverLocale', () => ({ getServerLocale: async () => 'el' }));

const fetchMock = vi.fn();
const NOON = Date.parse('2026-12-30T12:00:00Z');

// What Next keys a saved response on: the address and the headers.
const keyOf = (call: number) => JSON.stringify([fetchMock.mock.calls[call][0], fetchMock.mock.calls[call][1].headers]);

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOON);
    fetchMock.mockReset().mockImplementation(async () => new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

it("serverPublicConfigGet asks again in a new window, for the event types' pictures", async () => {
    await serverPublicConfigGet('/api/config', 'el');
    vi.setSystemTime(NOON + SIGNED_LINK_WINDOW_SECONDS * 1000);
    await serverPublicConfigGet('/api/config', 'el');

    expect(keyOf(1)).not.toBe(keyOf(0));
});

describe.each([
    ['serverPublicCachedGet', serverPublicCachedGet],
    ['serverPublicCachedGetOrNull', serverPublicCachedGetOrNull],
])('%s', (_name, get) => {
    it('never reuses a list with signed links after its window, however quiet the page was', async () => {
        await get('/api/themes', 300, { signedLinks: true });
        vi.setSystemTime(NOON + (SIGNED_LINK_WINDOW_SECONDS - 1) * 1000);
        await get('/api/themes', 300, { signedLinks: true });
        vi.setSystemTime(NOON + SIGNED_LINK_WINDOW_SECONDS * 1000);
        await get('/api/themes', 300, { signedLinks: true });

        expect(keyOf(1)).toBe(keyOf(0));
        expect(keyOf(2)).not.toBe(keyOf(0));
    });

    it('keeps one saved copy for a response without signed links', async () => {
        await get('/api/fonts', 300);
        vi.setSystemTime(NOON + 86_400_000);
        await get('/api/fonts', 300);

        expect(keyOf(1)).toBe(keyOf(0));
    });
});
