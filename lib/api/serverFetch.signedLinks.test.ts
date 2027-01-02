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

describe('when the backend is down', () => {
    // Next's saved copies, reduced to what matters here: keyed by address and headers, only a 200 is kept.
    const saved = new Map<string, string>();
    let backend: () => Response;

    beforeEach(() => {
        saved.clear();
        backend = () => Response.json({ from: 'backend' });
        fetchMock.mockImplementation(async (url: string, init: RequestInit) => {
            const key = JSON.stringify([url, init.headers]);
            const copy = saved.get(key);
            if (copy) return new Response(copy, { status: 200 });
            const res = backend();
            if (res.status === 200) saved.set(key, await res.clone().text());
            return res;
        });
    });

    const laterBy = (windows: number) => vi.setSystemTime(NOON + windows * SIGNED_LINK_WINDOW_SECONDS * 1000);
    const DOWN: [string, () => Response][] = [
        [
            'does not answer',
            () => {
                throw new TypeError('fetch failed');
            },
        ],
        ['answers 502', () => new Response(null, { status: 502 })],
        ['answers 429', () => new Response(null, { status: 429 })],
    ];
    const READS: [string, () => Promise<unknown>][] = [
        ['serverPublicConfigGet', () => serverPublicConfigGet('/api/config', 'el')],
        ['serverPublicCachedGet', () => serverPublicCachedGet('/api/themes', 300, { signedLinks: true })],
        ['serverPublicCachedGetOrNull', () => serverPublicCachedGetOrNull('/api/themes', 300, { signedLinks: true })],
    ];

    describe.each(READS)('%s', (_name, read) => {
        it.each(DOWN)("uses the last window's copy when the backend %s", async (_how, down) => {
            await read();
            laterBy(1);
            backend = down;

            await expect(read()).resolves.toEqual({ from: 'backend' });
        });

        it('fails two windows on, when the links in the copy may have expired', async () => {
            await read();
            laterBy(2);
            backend = () => new Response(null, { status: 502 });

            await expect(read()).rejects.toThrow('502');
        });

        it('reads a new copy as soon as the backend is back', async () => {
            await read();
            laterBy(1);
            backend = () => new Response(null, { status: 502 });
            await read();
            backend = () => Response.json({ from: 'backend again' });

            await expect(read()).resolves.toEqual({ from: 'backend again' });
        });

        it('fails with the first error when there is no copy at all', async () => {
            backend = () => {
                throw new TypeError('fetch failed');
            };

            await expect(read()).rejects.toThrow('fetch failed');
        });
    });

    it('takes a 404 as the answer, not as a failure', async () => {
        await serverPublicCachedGetOrNull('/api/themes/x', 300, { signedLinks: true });
        laterBy(1);
        backend = () => new Response(null, { status: 404 });

        await expect(serverPublicCachedGetOrNull('/api/themes/x', 300, { signedLinks: true })).resolves.toBeNull();
    });

    it('asks once for a response without signed links, which has no window', async () => {
        backend = () => new Response(null, { status: 502 });

        await expect(serverPublicCachedGet('/api/fonts', 300)).rejects.toThrow('502');
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});
