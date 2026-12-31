import { describe, expect, it } from 'vitest';

import type { EventCapabilitiesDto, EventHome, EventModuleResponseDto, EventStatus } from '@/lib/api/types';
import {
    eventCapabilities,
    eventHomeHref,
    isInvitationOnly,
    isLiteEventRouteAllowed,
    isLiveLiteEvent,
    liteModulePages,
    offersDateAndPlace,
} from '@/lib/eventCapabilities';

function module_(moduleKey: string, isEnabled = true): EventModuleResponseDto {
    return {
        id: moduleKey,
        eventId: 'e1',
        moduleKey,
        isEnabled,
        isAvailable: isEnabled,
        configuration: null,
        createdAt: '2026-11-02T00:00:00Z',
    } as EventModuleResponseDto;
}

function capabilities(kind: 'FULL' | 'LITE', home: EventHome): EventCapabilitiesDto {
    const full = kind === 'FULL';
    return {
        kind,
        home,
        takesGuests: full,
        hasSchedule: true,
        showsDetailsSettings: full,
        showsShareLinks: full,
        showsGuestCode: !full,
        guestCodeActions: full ? [] : ['UPLOAD'],
    };
}

// One row per plan the backend sells, by what it answers for the event.
const PLANS = {
    QR: { modules: [module_('gallery')], capabilities: capabilities('LITE', 'GALLERY') },
    WISHBOOK: { modules: [module_('wishbook')], capabilities: capabilities('LITE', 'WISHBOOK') },
    BUNDLE: { modules: [module_('gallery'), module_('wishbook')], capabilities: capabilities('LITE', 'GALLERY') },
    START: { modules: [module_('posts'), module_('gallery')], capabilities: capabilities('FULL', 'FEED') },
    INVITATION: {
        modules: [module_('save_my_date'), module_('rsvp')],
        capabilities: {
            ...capabilities('LITE', 'MANAGE'),
            showsDetailsSettings: true,
            showsShareLinks: true,
            showsGuestCode: false,
            guestCodeActions: [],
        },
    },
};

type State = { status: EventStatus; deletedAt: string | null; suspended: boolean };
const STATES: Record<string, State> = {
    live: { status: 'ACTIVE', deletedAt: null, suspended: false },
    draft: { status: 'DRAFT', deletedAt: null, suspended: false },
    deleted: { status: 'ACTIVE', deletedAt: '2026-11-01T00:00:00Z', suspended: false },
    suspended: { status: 'ACTIVE', deletedAt: null, suspended: true },
};

function event_(plan: keyof typeof PLANS, state: keyof typeof STATES = 'live') {
    // Nothing is available on a draft.
    const modules = PLANS[plan].modules.map((module) => (state === 'draft' ? { ...module, isAvailable: false } : module));
    return { id: 'e1', ...PLANS[plan], ...STATES[state], modules };
}

describe('eventHomeHref', () => {
    it.each([
        ['QR', 'live', '/events/e1/tools/gallery'],
        ['WISHBOOK', 'live', '/events/e1/tools/wishbook'],
        ['BUNDLE', 'live', '/events/e1/tools/gallery'],
        ['START', 'live', '/events/e1/feed'],
        ['INVITATION', 'live', '/events/e1/feed'],
        ['INVITATION', 'draft', '/events/e1/manage'],
        ['INVITATION', 'deleted', '/events/e1/manage'],
        ['QR', 'draft', '/events/e1/manage'],
        ['START', 'draft', '/events/e1/manage'],
        ['WISHBOOK', 'deleted', '/events/e1/manage'],
        ['START', 'deleted', '/events/e1/manage'],
        ['QR', 'suspended', '/events/e1/feed'],
    ] as const)('%s, %s: %s', (plan, state, href) => {
        expect(eventHomeHref(event_(plan, state))).toBe(href);
    });

    it('lets an invitation-only event with a wishlist reach its gift account', () => {
        const modules = (keys: string[]) => keys.map((moduleKey) => module_(moduleKey as never, true));
        const invitation = event_('INVITATION');
        expect(isLiteEventRouteAllowed('/events/e1/tools/gifts', invitation)).toBe(false);
        const withWishlist = { ...invitation, modules: [...invitation.modules, ...modules(['wishlist'])] };
        expect(isLiteEventRouteAllowed('/events/e1/tools/gifts', withWishlist)).toBe(true);
    });

    it('opens an unpaid event on its invitation when the server says it can be set up', () => {
        const draft = event_('INVITATION', 'draft');
        const modules = draft.modules.map((module) => ({ ...module, isAvailableForSetup: true }));
        expect(eventHomeHref({ ...draft, modules })).toBe('/events/e1/feed');
        expect(eventHomeHref({ ...draft, modules, deletedAt: '2026-11-01T00:00:00Z' })).toBe('/events/e1/manage');
        const start = event_('START', 'draft');
        const without = start.modules.map((module) => ({ ...module, isAvailableForSetup: true }));
        expect(eventHomeHref({ ...start, modules: without })).toBe('/events/e1/manage');
    });

    it('opens manage for a lite event with neither module', () => {
        expect(eventHomeHref({ ...event_('QR'), modules: [], capabilities: capabilities('LITE', 'MANAGE') })).toBe('/events/e1/manage');
    });
});

describe('isLiveLiteEvent', () => {
    it.each([
        ['QR', 'live', true],
        ['WISHBOOK', 'live', true],
        ['BUNDLE', 'live', true],
        ['START', 'live', false],
        ['QR', 'draft', false],
        ['QR', 'deleted', false],
        ['QR', 'suspended', false],
    ] as const)('%s, %s: %s', (plan, state, expected) => {
        expect(isLiveLiteEvent(event_(plan, state))).toBe(expected);
    });

    it('is false without an event', () => {
        expect(isLiveLiteEvent(null)).toBe(false);
    });
});

describe('eventCapabilities', () => {
    it('passes on what the backend sent', () => {
        expect(eventCapabilities(event_('BUNDLE'))).toEqual(PLANS.BUNDLE.capabilities);
    });

    it('has none for a suspended event', () => {
        expect(eventCapabilities(event_('START', 'suspended'))).toBeNull();
    });

    it('reads an event without them (an old demo snapshot) as full', () => {
        const capabilities_ = eventCapabilities({ ...event_('START'), capabilities: undefined });
        expect(capabilities_).toMatchObject({ kind: 'FULL', home: 'FEED', takesGuests: true, hasSchedule: true });
    });
});

describe('offersDateAndPlace', () => {
    it('offers them on a full event and a Save my date-only event', () => {
        expect(offersDateAndPlace({ ...PLANS.START, suspended: false })).toBe(true);
        expect(offersDateAndPlace({ suspended: false, capabilities: { ...PLANS.INVITATION.capabilities, showsDetailsSettings: true } })).toBe(true);
    });

    it('does not offer them on a Wishbook, QR or Bundle event', () => {
        expect(offersDateAndPlace({ ...PLANS.QR, suspended: false })).toBe(false);
        expect(offersDateAndPlace({ ...PLANS.WISHBOOK, suspended: false })).toBe(false);
        expect(offersDateAndPlace({ ...PLANS.BUNDLE, suspended: false })).toBe(false);
    });

    it('offers them on a Wishbook, QR or Bundle event that also has Save my date', () => {
        expect(offersDateAndPlace({ suspended: false, capabilities: { ...PLANS.WISHBOOK.capabilities, showsDetailsSettings: true } })).toBe(true);
    });

    it('offers them when the event has no capabilities, as a full event', () => {
        expect(offersDateAndPlace({ suspended: false, capabilities: undefined })).toBe(true);
    });
});

describe('isInvitationOnly', () => {
    const saveMyDate = module_('save_my_date');

    it('is Save my date without the feed', () => {
        expect(isInvitationOnly({ ...event_('QR'), modules: [saveMyDate] })).toBe(true);
        expect(isInvitationOnly({ ...event_('START'), modules: [module_('posts'), saveMyDate] })).toBe(false);
        expect(isInvitationOnly(event_('QR'))).toBe(false);
    });

    it('is not a suspended event, nor one without capabilities', () => {
        expect(isInvitationOnly({ ...event_('QR', 'suspended'), modules: [saveMyDate] })).toBe(false);
        expect(isInvitationOnly({ ...event_('QR'), modules: [saveMyDate], capabilities: undefined })).toBe(false);
    });
});

describe('liteModulePages', () => {
    it('lists the gallery and wishbook the plan paid for', () => {
        expect(liteModulePages(PLANS.QR.modules)).toEqual(['gallery']);
        expect(liteModulePages(PLANS.WISHBOOK.modules)).toEqual(['wishbook']);
        expect(liteModulePages(PLANS.BUNDLE.modules)).toEqual(['gallery', 'wishbook']);
        expect(liteModulePages([module_('gallery', false)])).toEqual([]);
    });
});

describe('isLiteEventRouteAllowed', () => {
    const bundle = event_('BUNDLE');

    it('allows the modules the plan has, manage, the QR card, plan pages and checkout', () => {
        for (const path of [
            '/events/e1/tools/gallery',
            '/events/e1/tools/wishbook',
            '/events/e1/manage',
            '/events/e1/manage/qr/link-1/card',
            '/events/e1/settings/plan',
            '/events/e1/settings/addons',
            '/events/e1/checkout/review',
            '/events/e1/checkout/success',
        ]) {
            expect(isLiteEventRouteAllowed(path, bundle)).toBe(true);
        }
    });

    it('blocks the feed, guest invitations and every other tool', () => {
        for (const path of [
            '/events/e1/feed',
            '/events/e1/story/schedule',
            '/events/e1/manage/qr',
            '/events/e1/manage/rsvp',
            '/events/e1/tools/gallery/qr',
            '/events/e1/tools/rsvp',
            '/events/e1/tools/playlist',
            '/events/e1/location',
        ]) {
            expect(isLiteEventRouteAllowed(path, bundle)).toBe(false);
        }
    });

    it('allows the Schedule page only with Save my date (KAN-328)', () => {
        expect(isLiteEventRouteAllowed('/events/e1/tools/schedule', event_('INVITATION'))).toBe(true);
        expect(isLiteEventRouteAllowed('/events/e1/tools/schedule', bundle)).toBe(false);
    });

    it('allows the invitation, its place, its link and its replies', () => {
        for (const path of [
            '/events/e1/feed',
            '/events/e1/location',
            '/events/e1/location/main',
            '/events/e1/location/secondary',
            '/events/e1/manage/qr',
            '/events/e1/manage/rsvp/reports/attending',
        ]) {
            expect(isLiteEventRouteAllowed(path, event_('INVITATION')), path).toBe(true);
        }
        expect(isLiteEventRouteAllowed('/events/e1/tools/playlist', event_('INVITATION'))).toBe(false);
        expect(isLiteEventRouteAllowed('/events/e1/manage/rsvp/reports/attending', bundle)).toBe(false);
    });

    it('allows the invitation beside the photo gallery an event opens on', () => {
        const event = { ...event_('QR'), modules: [module_('gallery'), module_('save_my_date')] };
        for (const path of ['/events/e1/feed', '/events/e1/location', '/events/e1/tools/schedule', '/events/e1/tools/gallery']) {
            expect(isLiteEventRouteAllowed(path, event), path).toBe(true);
        }
    });

    it('allows Boy or Girl? on an invitation that has it', () => {
        const path = '/events/e1/tools/he-or-she';
        const reveal = { ...event_('INVITATION'), modules: [module_('save_my_date'), module_('he_or_she')] };
        expect(isLiteEventRouteAllowed(path, reveal)).toBe(true);
        expect(isLiteEventRouteAllowed(path, event_('INVITATION'))).toBe(false);
        expect(isLiteEventRouteAllowed(path, { ...event_('QR'), modules: [module_('gallery'), module_('he_or_she')] })).toBe(false);
    });

    it('blocks a module the plan lacks', () => {
        expect(isLiteEventRouteAllowed('/events/e1/tools/wishbook', event_('QR'))).toBe(false);
    });
});
