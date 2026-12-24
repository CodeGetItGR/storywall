import { afterEach, describe, expect, it, vi } from 'vitest';

import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { setupConfig } from '@/lib/invitationSetup/config';
import { isSetupRequest, markedSettings, opensByItself, rememberSetupOnDevice, setupHref, setupMarker, withoutSetupParam } from '@/lib/invitationSetup/opening';

const event = (over: object = {}) => ({ id: 'e-1', eventType: 'WEDDING' as const, createdAt: EVERY_SECTION_SINCE, brandingSettings: {}, ...over });

afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
});

describe('setupConfig', () => {
    it.each(['WEDDING', 'BAPTISM', 'BIRTHDAY', 'BABY_SHOWER', 'GENDER_REVEAL', 'GRADUATION'])('ends with the extras on %s', (type) => {
        expect(setupConfig(type)?.steps.at(-1)).toBe('extras');
    });

    it('is not there for events that cannot have an invitation', () => {
        expect(['PRIVATE_PARTY', 'SOCIAL_EVENT', 'REUNION'].map(setupConfig)).toEqual([null, null, null]);
    });

    it('asks each type for its own things', () => {
        expect(setupConfig('BAPTISM')).toMatchObject({ couple: false, receptionTime: '14:00' });
        expect(setupConfig('BAPTISM')?.extras).toEqual(['rsvp', 'program', 'contact', 'parents', 'godparents', 'stay', 'gift', 'gallery', 'faq']);
        expect(setupConfig('BIRTHDAY')?.extras).not.toContain('gift');
        expect(setupConfig('BABY_SHOWER')?.extras).toContain('gift');
        expect(setupConfig('GRADUATION')).toMatchObject({ steps: ['names', 'place', 'graduates', 'text', 'extras'], receptionTime: null });
    });
});

describe('opensByItself', () => {
    it('opens on a new event nobody closed it on', () => {
        expect(opensByItself(event())).toBe(true);
        expect(opensByItself(event({ eventType: 'BAPTISM' }))).toBe(true);
    });

    it('stays away from older events and other types', () => {
        expect(opensByItself(event({ createdAt: '2026-12-20T23:59:59Z' }))).toBe(false);
        expect(opensByItself(event({ eventType: 'PRIVATE_PARTY' }))).toBe(false);
        expect(opensByItself(event({ createdAt: 'nonsense' }))).toBe(false);
    });

    it.each(['closed', 'done'])('stays away once it was %s', (marker) => {
        expect(opensByItself(event({ brandingSettings: { invitationSetup: marker } }))).toBe(false);
    });

    it("remembers on this device when the event couldn't be saved", () => {
        rememberSetupOnDevice('e-1', 'closed');
        expect(opensByItself(event())).toBe(false);
        expect(opensByItself(event({ id: 'e-2' }))).toBe(true);
    });

    it('works with storage blocked or broken, and without settings', () => {
        window.localStorage.setItem('storywall.invitationSetup', '{nope');
        expect(opensByItself(event())).toBe(true);
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        expect(() => rememberSetupOnDevice('e-1', 'closed')).not.toThrow();
        expect(setupMarker(event({ brandingSettings: null }) as never)).toBeNull();
    });
});

describe('markedSettings', () => {
    it("keeps the event's other settings", () => {
        expect(markedSettings(event({ brandingSettings: { a: 1 } }), 'closed')).toEqual({ a: 1, invitationSetup: 'closed' });
        expect(markedSettings(event({ brandingSettings: { invitationSetup: 'closed' } }), 'done')).toEqual({ invitationSetup: 'done' });
    });

    it('changes nothing when already so, and never undoes a finish', () => {
        expect(markedSettings(event({ brandingSettings: { invitationSetup: 'closed' } }), 'closed')).toBeNull();
        expect(markedSettings(event({ brandingSettings: { invitationSetup: 'done' } }), 'closed')).toBeNull();
    });
});

describe('the link that opens it again', () => {
    it('is read once and leaves the rest of the address', () => {
        const url = new URL(setupHref('e-1'), 'https://x.test');
        expect(isSetupRequest(url.searchParams)).toBe(true);
        expect(isSetupRequest(new URLSearchParams('setup=2'))).toBe(false);
        expect(withoutSetupParam('/feed', 'setup=1&view=invitation')).toBe('/feed?view=invitation');
        expect(withoutSetupParam('/feed', 'setup=1')).toBe('/feed');
    });
});
