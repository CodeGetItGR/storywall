import { describe, expect, it } from 'vitest';

import type { DemoSnapshotDto, EventDetailResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { buildFixtureSnapshot } from '@/lib/demo/__fixtures__/demoSnapshot';
import { demoInvitationResolution, demoPublicFeed, hasDemoInvitation } from '@/lib/demo/demoInvitation';
import { createDemoSession, swapSnapshotLinks } from '@/lib/demo/demoSession';

const modules = (...keys: string[]) => keys.map((moduleKey) => ({ moduleKey, isAvailable: true })) as unknown as EventDetailResponseDto['modules'];

const section = (type: string, extra: object = {}) => ({ id: type, type, name: type, visible: true, ...extra });

function layoutOf(sections: object[], imageUrls: Record<string, string> = {}): FeedLayoutDto {
    return { themeSlug: null, revision: 1, document: { sections }, design: null, imageUrls, updatedAt: '2026-01-01T00:00:00Z' };
}

function snapshotWith(overrides: Partial<DemoSnapshotDto>, ...keys: string[]): DemoSnapshotDto {
    const base = buildFixtureSnapshot();
    return { ...base, event: { ...base.event, description: 'Come', modules: modules(...keys) }, ...overrides };
}

const sectionsOf = (layout: FeedLayoutDto | null) => (layout?.document as { sections: object[] }).sections;

describe('hasDemoInvitation', () => {
    const has = (snapshot: DemoSnapshotDto) => hasDemoInvitation(createDemoSession('WEDDING', snapshot, 'v1', 'Free'));

    it('needs both a saved invitation and Save my date', () => {
        window.localStorage.clear();
        expect(has(snapshotWith({ feedLayout: layoutOf([]) }, 'save_my_date'))).toBe(true);
        window.localStorage.clear();
        expect(has(snapshotWith({ feedLayout: layoutOf([]) }))).toBe(false);
        window.localStorage.clear();
        expect(has(snapshotWith({ feedLayout: null }, 'save_my_date'))).toBe(false);
    });

    it('is false on a backend that does not send the invitation', () => {
        window.localStorage.clear();
        expect(has(snapshotWith({}, 'save_my_date'))).toBe(false);
    });
});

describe('swapSnapshotLinks', () => {
    it("takes the invitation's new picture links", () => {
        window.localStorage.clear();
        const session = createDemoSession('WEDDING', snapshotWith({ feedLayout: layoutOf([], { a: 'https://x.test/a?sig=1' }) }), 'v1', 'Free');
        swapSnapshotLinks(session, snapshotWith({ feedLayout: layoutOf([], { a: 'https://x.test/a?sig=2' }) }));
        expect(session.feedLayout?.imageUrls).toEqual({ a: 'https://x.test/a?sig=2' });
    });
});

describe('demoPublicFeed', () => {
    const { event } = snapshotWith({}, 'save_my_date', 'rsvp', 'schedule', 'wishbook');

    it("leaves out Social Feed's sections and cuts a members-only one to its name", () => {
        const feed = demoPublicFeed(
            event,
            layoutOf([
                section('date'),
                section('feedPrompt'),
                section('gift', { membersOnly: true, data: { iban: 'secret' } }),
                section('feedPinned'),
            ]),
        );
        expect(sectionsOf(feed.layout)).toEqual([section('date'), { id: 'gift', type: 'gift', name: 'gift', visible: true, membersOnly: true }]);
    });

    it('gives the description only while its section shows it to everyone', () => {
        const description = (extra: object) => demoPublicFeed(event, layoutOf([section('feedDescription', extra)])).description;
        expect(description({})).toBe('Come');
        expect(description({ visible: false })).toBeNull();
        expect(description({ membersOnly: true })).toBeNull();
        expect(demoPublicFeed(event, layoutOf([])).description).toBeNull();
    });

    it('names Save my date and the modules of the shown blocks the event has', () => {
        const block = (id: string, module: string, extra: object = {}) => ({ ...section('feedModule', extra), id, data: { module } });
        const feed = demoPublicFeed(event, layoutOf([block('a', 'wishbook'), block('b', 'playlist'), block('c', 'rsvp', { visible: false })]));
        expect(feed.modules).toEqual(['save_my_date', 'wishbook']);
    });

    it('takes replies while the event is active, with the sessions that ask for one', () => {
        const session = (id: string, rsvpEnabled: boolean, deletedAt: string | null = null) => ({
            id,
            title: id,
            startAt: null,
            displayOrder: 0,
            rsvpEnabled,
            deletedAt,
        });
        const withSessions = {
            ...event,
            sessions: [session('church', true), session('hall', false), session('old', true, '2026-01-01T00:00:00Z')],
        } as unknown as EventDetailResponseDto;
        const feed = demoPublicFeed(withSessions, layoutOf([]));
        expect(feed.rsvpOpen).toBe(true);
        expect(feed.event.rsvp?.sessions).toEqual([{ id: 'church', title: 'church', startAt: null }]);
        expect(demoPublicFeed({ ...event, status: 'DRAFT' }, layoutOf([])).rsvpOpen).toBe(false);
        expect(demoPublicFeed({ ...event, modules: modules('save_my_date') }, layoutOf([]))).toMatchObject({
            rsvpOpen: false,
            event: { rsvp: null },
        });
    });

    it('is read beside an active join link', () => {
        expect(demoInvitationResolution(event)).toMatchObject({ status: 'ACTIVE', targetType: 'EVENT_JOIN', eventId: event.id });
    });
});
