import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchShowcaseThemes } from '@/lib/invitation/serverThemeCatalogue';
import { SHOWCASE_EVENT_TYPES } from '@/lib/site/showcase';

const get = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/serverFetch', () => ({ serverPublicCachedGet: get, serverPublicCachedGetOrNull: vi.fn() }));

const typeOf = (path: string) => new URL(path, 'http://x').searchParams.get('eventType') as string;

beforeEach(() => {
    get.mockReset();
});

describe('fetchShowcaseThemes', () => {
    it('asks for every event type and keeps the lists that answer', async () => {
        get.mockImplementation(async (path: string) => {
            const eventType = typeOf(path);
            if (eventType === 'BAPTISM') throw new Error('down');
            return eventType === 'WEDDING' || eventType === 'REUNION' ? [{ slug: eventType, eventType }] : [];
        });
        expect((await fetchShowcaseThemes()).map(({ slug }) => slug)).toEqual(['WEDDING', 'REUNION']);
        expect(get.mock.calls.map(([path]) => typeOf(path))).toEqual([...SHOWCASE_EVENT_TYPES]);
        expect(get.mock.calls.map(([, , options]) => options)).toEqual(SHOWCASE_EVENT_TYPES.map(() => ({ signedLinks: true })));
    });

    it('gives nothing when the server is down', async () => {
        get.mockRejectedValue(new Error('down'));
        expect(await fetchShowcaseThemes()).toEqual([]);
    });
});
