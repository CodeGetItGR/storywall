import { afterEach, describe, expect, it, vi } from 'vitest';

import { storyModules } from '@/.storybook/fixtures';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { setupConfig, setupSteps } from '@/lib/invitationSetup/config';
import {
    guideAsksRole,
    isSetupRequest,
    markedSettings,
    opensByItself,
    rememberSetupOnDevice,
    setupHref,
    setupMarker,
    withoutSetupParam,
} from '@/lib/invitationSetup/opening';
import { SHOWCASE_EVENT_TYPES } from '@/lib/site/showcase';

const event = (over: object = {}) => ({ id: 'e-1', eventType: 'WEDDING' as const, createdAt: EVERY_SECTION_SINCE, brandingSettings: {}, ...over });

afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
});

describe('setupConfig', () => {
    it.each(SHOWCASE_EVENT_TYPES)('ends with the extras on %s', (type) => {
        expect(setupConfig(type)?.steps.at(-1)).toBe('extras');
    });

    it('is not there for a type it does not know', () => {
        expect(setupConfig('SOMETHING_NEW')).toBeNull();
    });

    it('is the one of a birthday for the types without their own', () => {
        for (const type of ['PRIVATE_PARTY', 'SOCIAL_EVENT', 'REUNION']) expect(setupConfig(type)).toBe(setupConfig('BIRTHDAY'));
    });

    it('asks each type for its own things', () => {
        expect(setupConfig('BAPTISM')).toMatchObject({ couple: false, receptionTime: '14:00' });
        expect(setupConfig('BAPTISM')?.extras).toEqual(expect.arrayContaining(['parents', 'godparents', 'quizPolls']));
        // A wedding's parents are asked with the couple.
        expect(setupConfig('WEDDING')?.extras).toContain('couple');
        expect(setupConfig('WEDDING')?.extras).not.toContain('parents');
        // Which of them an event really has is up to its modules and its type's sections (lib/invitationSetup/extras).
        expect(setupConfig('WEDDING')?.extras).not.toContain('heOrShe');
        expect(setupConfig('GENDER_REVEAL')?.extras).toEqual(expect.arrayContaining(['heOrShe', 'dressCode']));
        expect(setupConfig('GRADUATION')).toMatchObject({ steps: ['names', 'place', 'graduates', 'text', 'extras'], receptionTime: null });
    });
});

describe('setupSteps', () => {
    it("asks the host's role first and about the partner last, where there is something to ask", () => {
        expect(setupSteps('WEDDING', { role: false, partner: false })).toEqual(['names', 'place', 'photo', 'text', 'extras']);
        expect(setupSteps('WEDDING', { role: true, partner: true })).toEqual(['role', 'names', 'place', 'photo', 'text', 'extras', 'partner']);
        expect(setupSteps('GRADUATION', { role: true, partner: false })).toEqual(['role', 'names', 'place', 'graduates', 'text', 'extras']);
    });
});

describe('guideAsksRole', () => {
    const asked = (over: object = {}, memberId: string | null = 'm-1') => guideAsksRole({ ...event(), modules: storyModules(['save_my_date']), ...over }, memberId);
    const closedBy = (memberId: string) => ({ brandingSettings: markedSettings(event(), 'closed', memberId) });
    const old = { createdAt: '2026-01-01T00:00:00Z' };

    it('is true while the guide still opens, and afterwards for each host it asked', () => {
        expect(asked()).toBe(true);
        expect(asked(closedBy('m-1'))).toBe(true);
        expect(asked({ ...closedBy('m-1'), ...old })).toBe(true);
    });

    it.each([
        ['a host it never asked, once another closed it', closedBy('m-2')],
        ['an older event', old],
        ['an event type without the guide', { eventType: 'SOMETHING_NEW' }],
        ['an event without an invitation', { modules: storyModules(['rsvp']) }],
    ])('is false for %s', (_name, over) => {
        expect(asked(over)).toBe(false);
    });

    it('is false for nobody in particular once it is closed', () => {
        expect(asked(closedBy('m-1'), null)).toBe(false);
    });
});

describe('opensByItself', () => {
    it('opens on a new event nobody closed it on', () => {
        expect(opensByItself(event())).toBe(true);
        expect(opensByItself(event({ eventType: 'BAPTISM' }))).toBe(true);
    });

    it('stays away from older events and other types', () => {
        expect(opensByItself(event({ createdAt: '2026-12-20T23:59:59Z' }))).toBe(false);
        expect(opensByItself(event({ eventType: 'SOMETHING_NEW' }))).toBe(false);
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
    const marked = (invitationSetup: string, ...invitationSetupAsked: string[]) => ({ invitationSetup, invitationSetupAsked });
    const after = (brandingSettings: object, marker: 'closed' | 'done', memberId: string | null = 'm-1') =>
        markedSettings(event({ brandingSettings }), marker, memberId);

    it("keeps the event's other settings", () => {
        expect(after({ a: 1 }, 'closed')).toEqual({ a: 1, ...marked('closed', 'm-1') });
        expect(after(marked('closed', 'm-1'), 'done')).toEqual(marked('done', 'm-1'));
    });

    it('adds each host asked for their role, without losing the ones before or a finish', () => {
        expect(after(marked('closed', 'm-1'), 'done', 'm-2')).toEqual(marked('done', 'm-1', 'm-2'));
        expect(after(marked('done', 'm-1'), 'closed', 'm-2')).toEqual(marked('done', 'm-1', 'm-2'));
        expect(after({ invitationSetup: 'closed' }, 'closed')).toEqual(marked('closed', 'm-1'));
        expect(after({ invitationSetup: 'closed', invitationSetupAsked: 'nonsense' }, 'closed')).toEqual(marked('closed', 'm-1'));
    });

    it('is only the mark for a host who was not asked', () => {
        expect(after({}, 'closed', null)).toEqual({ invitationSetup: 'closed' });
        expect(after(marked('closed', 'm-1'), 'done', null)).toEqual(marked('done', 'm-1'));
    });

    it('changes nothing when already so', () => {
        expect(after(marked('closed', 'm-1'), 'closed')).toBeNull();
        expect(after(marked('done', 'm-1'), 'closed')).toBeNull();
        expect(after({ invitationSetup: 'done' }, 'closed', null)).toBeNull();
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
