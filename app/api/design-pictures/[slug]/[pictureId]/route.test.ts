import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GET, HEAD } from './route';

const ID = 'p-00112233445566778899';
const context = (slug: string, pictureId: string) => ({ params: Promise.resolve({ slug, pictureId }) });
const request = (method = 'GET') => new NextRequest('https://storywall.test/api/design-pictures/x/y', { method });
const answer = (status: number, type = 'image/webp') => new Response(new Uint8Array([1, 2]), { status, headers: { 'Content-Type': type } });

describe('GET /api/design-pictures/[slug]/[pictureId]', () => {
    afterEach(() => vi.unstubAllGlobals());

    it.each(['image/webp', 'image/png', 'image/jpeg'])("gives a design's picture from our own address, kept for a year: %s", async (type) => {
        const fetchMock = vi.fn().mockResolvedValue(answer(200, type));
        vi.stubGlobal('fetch', fetchMock);

        const response = await GET(request(), context('to-tsirko', ID));

        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe(type);
        expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, s-maxage=31536000, immutable');
        expect(response.headers.get('x-content-type-options')).toBe('nosniff');
        expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array([1, 2]));
        expect(fetchMock.mock.calls[0][0]).toMatch(new RegExp(`/api/invitation-designs/to-tsirko/pictures/${ID}$`));
    });

    it('answers 404 to a name that can be no picture, without asking the backend', async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);
        for (const [slug, id] of [
            ['../admin', ID],
            ['To-tsirko', ID],
            ['a'.repeat(121), ID],
            ['to-tsirko', 'p-0011'],
            ['to-tsirko', `${ID}.webp`],
            ['to-tsirko', 'lion'],
        ]) {
            const response = await GET(request(), context(slug, id));
            expect([response.status, response.headers.get('cache-control')], `${slug}/${id}`).toEqual([404, 'no-store']);
        }
        expect(fetchMock).not.toHaveBeenCalled();
    });

    // A page or a drawing with a script in it would run on our own address.
    it.each(['text/html', 'image/svg+xml'])('gives nothing that is no picture: %s', async (type) => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(answer(200, type)));
        const response = await GET(request(), context('to-tsirko', ID));
        expect([response.status, response.headers.get('cache-control')]).toEqual([502, 'no-store']);
    });

    it('keeps no failure', async () => {
        for (const [status, expected] of [
            [404, 404],
            [500, 502],
        ]) {
            vi.stubGlobal('fetch', vi.fn().mockResolvedValue(answer(status)));
            const response = await GET(request(), context('to-tsirko', ID));
            expect([response.status, response.headers.get('cache-control')]).toEqual([expected, 'no-store']);
        }
    });

    it('answers HEAD without the bytes', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200, headers: { 'Content-Type': 'image/webp' } }));
        vi.stubGlobal('fetch', fetchMock);
        const response = await HEAD(request('HEAD'), context('to-tsirko', ID));
        expect([response.status, response.body, fetchMock.mock.calls[0][1].method]).toEqual([200, null, 'HEAD']);
    });
});
