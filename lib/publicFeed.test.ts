import { describe, expect, it } from 'vitest';

import type { PublicFeedDto, QrLinkResolutionDto } from '@/lib/api/types';
import { placeLocks, publicFeedEvent, publicFeedEventId, publicFeedLayout, publicJoinHref, publicModuleHref } from '@/lib/publicFeed';

function feed(overrides: Partial<PublicFeedDto> = {}): PublicFeedDto {
    return {
        layout: null,
        event: {
            title: 'Maria & Nikos',
            eventType: 'WEDDING',
            timezone: 'Europe/Athens',
            startAt: '2027-06-12T16:00:00Z',
            cover: { mediaId: 'm1', width: 1200, height: 800 },
            location: { name: 'Agios Nikolaos', address: null, mapsUrl: null },
            sessions: null,
            rsvp: null,
        },
        description: 'See you there',
        endAt: null,
        wallTheme: null,
        imageUrls: { m1: 'https://cdn.example/m1.jpg' },
        rsvpOpen: false,
        ...overrides,
    } as PublicFeedDto;
}

const lock = (id: string, at: number) => ({ id, type: 'feedModule', name: null, at }) as never;

describe('publicFeedEvent', () => {
    it('stands in for the event with what the public read gives', () => {
        const event = publicFeedEvent(feed({ modules: ['save_my_date', 'playlist'], rsvpOpen: true }), null, 'tok');

        expect(event.id).toBe(publicFeedEventId('tok'));
        expect(event.title).toBe('Maria & Nikos');
        expect(event.coverMedia?.mediaUrl).toBe('https://cdn.example/m1.jpg');
        expect(event.modules.map((module) => module.moduleKey)).toEqual(['save_my_date', 'playlist', 'rsvp']);
        expect(event.hosts).toEqual([]);
    });

    it("falls back to the join link's cover and title, and has no modules from an older backend", () => {
        const resolution = { eventTitle: 'Party', coverMedia: { mediaUrl: 'https://cdn.example/qr.jpg' } } as QrLinkResolutionDto;
        const event = publicFeedEvent(feed({ event: { ...feed().event, title: '', cover: null }, imageUrls: {} }), resolution, 'tok');

        expect(event.title).toBe('Party');
        expect(event.coverMedia?.mediaUrl).toBe('https://cdn.example/qr.jpg');
        expect(event.modules).toEqual([]);
    });
});

describe('publicFeedEvent on a new event (the finished look)', () => {
    it("carries a new event's date, and none for an older one or from an older backend", () => {
        expect(publicFeedEvent(feed({ createdAt: '2026-12-22T10:00:00Z' }), null, 'tok').createdAt).toBe('2026-12-22T10:00:00Z');
        expect(publicFeedEvent(feed({ createdAt: '2026-12-01T10:00:00Z' }), null, 'tok').createdAt).toBe('');
        expect(publicFeedEvent(feed(), null, 'tok').createdAt).toBe('');
    });
});

describe('publicFeedLayout', () => {
    it("adds the cover's URL to the layout's images", () => {
        const layout = publicFeedLayout(feed({ layout: { sections: [], imageUrls: { a: 'https://cdn.example/a.jpg' } } as never }));
        expect(layout?.imageUrls).toEqual({ m1: 'https://cdn.example/m1.jpg', a: 'https://cdn.example/a.jpg' });
        expect(publicFeedLayout(feed())).toBeNull();
    });
});

describe('join links', () => {
    it('joins on the invite page, then opens the tool', () => {
        expect(publicJoinHref('inv')).toBe('/invite/inv');
        expect(publicModuleHref('inv', 'e1', 'gallery')).toBe(`/invite/inv?next=${encodeURIComponent('/events/e1/tools/gallery')}`);
        expect(publicModuleHref('inv', null, 'gallery')).toBe('/invite/inv');
    });
});

describe('placeLocks', () => {
    it('puts each lock after the drawn block before it', () => {
        const places = placeLocks(['a', 'x', 'b', 'y'], ['a', 'b'], [lock('x', 1), lock('y', 3)]);
        expect(places.get('a')?.map((item) => item.id)).toEqual(['x']);
        expect(places.get('b')?.map((item) => item.id)).toEqual(['y']);
    });

    it('moves a lock up past blocks that do not draw, or to the top', () => {
        const places = placeLocks(['x', 'a', 'hidden', 'y'], ['a'], [lock('y', 3), lock('x', 0)]);
        expect(places.get(null)?.map((item) => item.id)).toEqual(['x']);
        expect(places.get('a')?.map((item) => item.id)).toEqual(['y']);
    });
});
