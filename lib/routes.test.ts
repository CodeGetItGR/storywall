import { describe, expect, it } from 'vitest';

import { registerDemoEventRoute } from '@/lib/demo/demoRouting';
import { routes } from '@/lib/routes';

const DEMO_EVENT_ID = 'evt-demo-wedding';
registerDemoEventRoute(DEMO_EVENT_ID, 'wedding');

describe('routes.events.new', () => {
    it('carries a discount code', () => {
        expect(routes.events.new({ type: 'wedding', code: 'SUMMER27' })).toBe('/events/new?type=wedding&code=SUMMER27');
    });
});

describe('routes for trying a design', () => {
    it('opens a design in the language of the page that links to it', () => {
        expect(routes.tryDesign('olive', 'el')).toBe('/try?design=olive&lang=el');
        expect(routes.tryDesign('olive', 'en')).toBe('/try?design=olive&lang=en');
    });

    it('opens a started invitation', () => {
        expect(routes.tryTrial('trial-1')).toBe('/try/trial-1');
    });
});

describe('routes.events for a registered demo event id', () => {
    it('feed() resolves under /demo instead of /events/{id}', () => {
        expect(routes.events.feed(DEMO_EVENT_ID)).toBe('/demo/wedding/feed');
    });

    it('manage() resolves under /demo', () => {
        expect(routes.events.manage(DEMO_EVENT_ID)).toBe('/demo/wedding/manage');
    });

    it('tools.gallery() resolves under /demo', () => {
        expect(routes.events.tools.gallery(DEMO_EVENT_ID)).toBe('/demo/wedding/tools/gallery');
    });

    it('tools.wishbook() resolves under /demo', () => {
        expect(routes.events.tools.wishbook(DEMO_EVENT_ID)).toBe('/demo/wedding/tools/wishbook');
    });

    it('tools.rsvp() resolves under /demo', () => {
        expect(routes.events.tools.rsvp(DEMO_EVENT_ID)).toBe('/demo/wedding/tools/rsvp');
    });


    it('rsvpReport() with from resolves under /demo', () => {
        expect(routes.events.rsvpReport(DEMO_EVENT_ID, 'FULL_LIST', 'vendor')).toBe('/demo/wedding/manage/rsvp/reports/FULL_LIST?from=vendor');
    });

    it('a real event id is unaffected', () => {
        expect(routes.events.feed('real-event-id')).toBe('/events/real-event-id/feed');
    });

    it('manage() with a tab param includes it in the query string', () => {
        expect(routes.events.manage('real-event-id', { tab: 'billing' })).toBe('/events/real-event-id/manage?tab=billing');
    });

    it('rsvpReport() carries no param by default (manage origin)', () => {
        expect(routes.events.rsvpReport('real-event-id', 'FULL_LIST')).toBe('/events/real-event-id/manage/rsvp/reports/FULL_LIST');
    });

    it('rsvpSubmit() opens the form on one session', () => {
        expect(routes.events.tools.rsvpSubmit('real-event-id', null, { session: 's-1' })).toBe('/events/real-event-id/tools/rsvp/submit?session=s-1');
        expect(routes.events.tools.rsvpSubmit('real-event-id')).toBe('/events/real-event-id/tools/rsvp/submit');
    });

    it('leaves unregistered event ids on /events/{id}', () => {
        expect(routes.events.feed('evt-real')).toBe('/events/evt-real/feed');
    });
});

// /demo and /demo/{slug} only redirect to the feed, so links skip that round trip.
describe('demo entry links', () => {
    it('open the default demo on its feed', () => {
        expect(routes.demo).toBe('/demo/wedding/feed');
    });

    it("open an event type's demo on its feed", () => {
        expect(routes.demoEventType('baby-shower')).toBe('/demo/baby-shower/feed');
    });
});
