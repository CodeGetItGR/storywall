import { describe, expect, it } from 'vitest';

import type { EventDetailResponseDto, EventModuleResponseDto } from '@/lib/api/types';
import {
    canSetUpModule,
    canSetUpSchedule,
    draftSetupEvent,
    isDraftInvitationPage,
    isDraftInvitationRouteAllowed,
    isDraftWithInvitation,
} from '@/lib/draftInvitation';

function module_(moduleKey: string, isAvailableForSetup?: boolean | null, isAvailable = false): EventModuleResponseDto {
    return { moduleKey, isEnabled: true, isAvailable, isAvailableForSetup } as EventModuleResponseDto;
}

function event(overrides: Partial<EventDetailResponseDto> = {}): EventDetailResponseDto {
    return {
        id: 'e1',
        status: 'DRAFT',
        deletedAt: null,
        modules: [module_('save_my_date', true), module_('posts', true), module_('wishlist', true), module_('gallery', false)],
        ...overrides,
    } as EventDetailResponseDto;
}

describe('canSetUpModule', () => {
    it('follows isAvailableForSetup', () => {
        expect(canSetUpModule([module_('gallery', true)], 'gallery')).toBe(true);
        expect(canSetUpModule([module_('gallery', false)], 'gallery')).toBe(false);
    });

    it('reads isAvailable where the field is missing or null, as an older server sends it', () => {
        expect(canSetUpModule([module_('gallery', undefined, true)], 'gallery')).toBe(true);
        expect(canSetUpModule([module_('gallery', null, true)], 'gallery')).toBe(true);
        expect(canSetUpModule([module_('gallery', undefined, false)], 'gallery')).toBe(false);
    });

    it('is false without the module or the list', () => {
        expect(canSetUpModule([], 'gallery')).toBe(false);
        expect(canSetUpModule(undefined, 'gallery')).toBe(false);
    });
});

describe('isDraftWithInvitation', () => {
    it('is an unpaid event whose invitation can be set up', () => {
        expect(isDraftWithInvitation(event())).toBe(true);
    });

    it.each([
        ['a published event', event({ status: 'ACTIVE' })],
        ['a deleted draft', event({ deletedAt: '2026-12-30T10:00:00Z' })],
        ['a suspended draft', event({ suspended: true })],
        ['a draft without the invitation', event({ modules: [module_('save_my_date', false)] })],
        ['a draft from an older server', event({ modules: [module_('save_my_date')] })],
        ['a draft with no modules listed', { id: 'e1', status: 'DRAFT' } as EventDetailResponseDto],
        ['no event', null],
    ])('is not %s', (_name, value) => {
        expect(isDraftWithInvitation(value)).toBe(false);
    });
});

describe('canSetUpSchedule', () => {
    it('is open to an unpaid invitation, and closed where neither the schedule nor the invitation is', () => {
        expect(canSetUpSchedule(event().modules)).toBe(true);
        expect(canSetUpSchedule([module_('schedule', true)])).toBe(true);
        expect(canSetUpSchedule([module_('schedule', false), module_('save_my_date', false)])).toBe(false);
    });
});

describe('draftSetupEvent', () => {
    const available = (value: EventDetailResponseDto, key: string) => value.modules.find((entry) => entry.moduleKey === key)?.isAvailable;

    it("opens the invitation's own modules and leaves the feed's closed", () => {
        const opened = draftSetupEvent(event());
        expect(available(opened, 'save_my_date')).toBe(true);
        expect(available(opened, 'wishlist')).toBe(true);
        expect(available(opened, 'posts')).toBe(false);
        expect(available(opened, 'gallery')).toBe(false);
        expect(opened.status).toBe('DRAFT');
    });

    it('gives back every other event as it is', () => {
        const live = event({ status: 'ACTIVE' });
        expect(draftSetupEvent(live)).toBe(live);
        const older = event({ modules: [module_('save_my_date')] });
        expect(draftSetupEvent(older)).toBe(older);
    });
});

describe('isDraftInvitationRouteAllowed', () => {
    it.each([
        '/events/e1/feed',
        '/events/e1/location',
        '/events/e1/location/main',
        '/events/e1/location/secondary',
        '/events/e1/tools/schedule',
        '/events/e1/tools/gifts',
    ])('opens %s', (path) => {
        expect(isDraftInvitationRouteAllowed(path, event())).toBe(true);
    });

    it.each([
        '/events/e1/tools/gallery',
        '/events/e1/tools/wishbook',
        '/events/e1/tools/playlist',
        '/events/e1/tools/quiz',
        '/events/e1/manage/qr',
        '/events/e1/manage/vendors',
        '/events/e1/location/other',
        '/events/e2/feed',
    ])('closes %s', (path) => {
        expect(isDraftInvitationRouteAllowed(path, event())).toBe(false);
    });

    it('closes the gift account where the plan has no gifts, and everything without the invitation', () => {
        expect(isDraftInvitationRouteAllowed('/events/e1/tools/gifts', event({ modules: [module_('save_my_date', true)] }))).toBe(false);
        expect(isDraftInvitationRouteAllowed('/events/e1/feed', event({ modules: [module_('save_my_date', false)] }))).toBe(false);
    });
});

describe('isDraftInvitationPage', () => {
    it('is the feed page of an unpaid invitation alone', () => {
        expect(isDraftInvitationPage('/events/e1/feed', event())).toBe(true);
        expect(isDraftInvitationPage('/events/e1/tools/schedule', event())).toBe(false);
        expect(isDraftInvitationPage('/events/e1/feed', event({ status: 'ACTIVE' }))).toBe(false);
    });
});
