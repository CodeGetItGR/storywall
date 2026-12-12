import { describe, expect, it } from 'vitest';

import { isBusinessRoute, isEventPageRoute, isFeedRoute } from './utils';

describe('isBusinessRoute', () => {
    it('matches the business page only', () => {
        expect(isBusinessRoute('/business')).toBe(true);
        expect(isBusinessRoute('/businesses')).toBe(false);
        expect(isBusinessRoute('/events/abc/tools/vendors/me')).toBe(false);
    });
});

describe('isEventPageRoute', () => {
    it("matches an event's own pages, the demo event's and a post", () => {
        expect(isEventPageRoute('/events/abc/manage')).toBe(true);
        expect(isEventPageRoute('/events/abc/tools/playlist')).toBe(true);
        expect(isEventPageRoute('/demo/wedding/manage')).toBe(true);
        expect(isEventPageRoute('/post/p1')).toBe(true);
    });

    it('does not match pages outside an event', () => {
        expect(isEventPageRoute('/business')).toBe(false);
        expect(isEventPageRoute('/events/new')).toBe(false);
        expect(isEventPageRoute('/admin')).toBe(false);
    });
});

describe('isFeedRoute', () => {
    it('matches the event feed and the demo feed', () => {
        expect(isFeedRoute('/events/abc/feed')).toBe(true);
        expect(isFeedRoute('/demo/wedding/feed')).toBe(true);
    });

    it('does not match other event pages', () => {
        expect(isFeedRoute('/events/abc/tools/playlist')).toBe(false);
        expect(isFeedRoute('/demo/wedding/tools/playlist')).toBe(false);
    });
});
