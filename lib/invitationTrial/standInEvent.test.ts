import { describe, expect, it } from 'vitest';

import { COMBINATION_PLANS, eventPlan, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import { isDraftWithInvitation } from '@/lib/draftInvitation';
import { isInvitationOnly } from '@/lib/eventCapabilities';
import { EVERY_SECTION_SINCE, isReadyInvitation } from '@/lib/feedStarterSections';
import { readEventValues } from '@/lib/invitationSetup/eventValues';
import { setupMarker } from '@/lib/invitationSetup/opening';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { standInEvent, standInSessions, TRIAL_EVENT_ID, trialModules } from '@/lib/invitationTrial/standInEvent';
import type { TrialDetails } from '@/lib/invitationTrial/types';

const details: TrialDetails = {
    ...EMPTY_TRIAL_DETAILS,
    title: 'Άννα & Νίκος',
    description: 'Hello',
    startAt: '2027-07-03T15:00:00Z',
    endAt: '2027-07-04T15:00:00Z',
    timezone: 'Europe/Athens',
    locationName: 'Church',
    locationAddress: 'Street 1',
    mapsUrl: 'https://maps.app.goo.gl/church',
    rsvpDeadline: '2027-06-20T20:59:00Z',
    coverImageId: 'cover-1',
    reception: { title: 'Δεξίωση', startAt: '2027-07-03T18:00:00Z', locationName: 'Villa', locationAddress: 'Road 2', mapsUrl: null },
};
const input = {
    eventType: 'WEDDING' as const,
    details,
    coverUrl: 'https://media.example/cover.jpg',
    modules: ['save_my_date', 'rsvp'],
    createdAt: '2027-01-02T00:00:00.000Z',
};

describe('standInEvent', () => {
    it('is an unpaid invitation with what the visitor typed', () => {
        const event = standInEvent(input);
        expect(event).toMatchObject({
            id: TRIAL_EVENT_ID,
            title: 'Άννα & Νίκος',
            description: 'Hello',
            eventType: 'WEDDING',
            status: 'DRAFT',
            theme: null,
            hosts: [],
            partnerBrandingPrompt: null,
            createdAt: '2027-01-02T00:00:00.000Z',
            schedule: { startAt: details.startAt, endAt: details.endAt, timezone: 'Europe/Athens', rsvpDeadline: details.rsvpDeadline },
            location: { name: 'Church', address: 'Street 1', mapsUrl: 'https://maps.app.goo.gl/church' },
            coverMedia: { id: 'cover-1', mediaUrl: 'https://media.example/cover.jpg', mediaType: 'IMAGE', status: 'READY' },
        });
        expect(isDraftWithInvitation(event)).toBe(true);
        expect(isInvitationOnly(event)).toBe(true);
        expect(event.modules.map((module) => [module.moduleKey, module.isAvailable])).toEqual([
            ['save_my_date', true],
            ['rsvp', true],
        ]);
    });

    it('opens empty before anything is typed', () => {
        const event = standInEvent({ ...input, details: EMPTY_TRIAL_DETAILS, coverUrl: null });
        expect(event).toMatchObject({ title: '', coverMedia: null, location: { name: null, address: null, mapsUrl: null } });
        expect(readEventValues(event, event.sessions ?? [])).toEqual({ names: ['', ''], date: '', time: '', ceremony: { name: '', address: '', mapLink: '' }, reception: null });
    });

    it('draws no cover without its picture', () => {
        expect(standInEvent({ ...input, coverUrl: null }).coverMedia).toBeNull();
        expect(standInEvent({ ...input, details: { ...details, coverImageId: null } }).coverMedia).toBeNull();
    });

    it.each(['2026-01-01T00:00:00Z', 'not a date'])('is always a new event, made at %s or not', (createdAt) => {
        const event = standInEvent({ ...input, createdAt });
        expect(event.createdAt).toBe(EVERY_SECTION_SINCE);
        expect(isReadyInvitation(event)).toBe(true);
    });

    it('carries the guide’s mark', () => {
        expect(setupMarker(standInEvent(input))).toBeNull();
        expect(setupMarker(standInEvent({ ...input, details: { ...details, setupMark: 'done' } }))).toBe('done');
    });
});

describe('standInSessions', () => {
    it("has the event's own date and place, then the reception", () => {
        const [main, reception, ...rest] = standInSessions('WEDDING', details, 'Τελετή');
        expect(rest).toEqual([]);
        expect(main).toMatchObject({ title: 'Τελετή', isMain: true, isSecondary: false, startAt: details.startAt, endAt: details.endAt, locationName: 'Church', displayOrder: 0 });
        expect(reception).toMatchObject({ title: 'Δεξίωση', isMain: false, isSecondary: true, startAt: '2027-07-03T18:00:00Z', locationName: 'Villa', displayOrder: 1 });
        expect(new Set([main.id, reception.id]).size).toBe(2);
        expect(main.eventId).toBe(TRIAL_EVENT_ID);
    });

    it('has the main one alone without a reception', () => {
        expect(standInSessions('WEDDING', EMPTY_TRIAL_DETAILS).map((session) => session.isMain)).toEqual([true]);
    });

    it('shows a second stop as an ordinary one for a type without a reception', () => {
        expect(standInSessions('BIRTHDAY', details)[1]).toMatchObject({ isMain: false, isSecondary: false });
    });

    it('is what the event embeds', () => {
        expect(standInEvent({ ...input, mainSessionTitle: 'Τελετή' }).sessions).toEqual(standInSessions('WEDDING', details, 'Τελετή'));
    });
});

describe('trialModules', () => {
    it('is what every plan with the invitation has between them, where it is not sold alone', () => {
        expect(trialModules(TABLE_PLANS.filter((plan) => plan.product !== 'INVITATION'))).toEqual(['save_my_date', 'schedule', 'rsvp', 'wishbook', 'gallery']);
    });

    it('is the invitation and the extras with a price, never what only costs more without one', () => {
        expect(trialModules(TABLE_PLANS)).toEqual(['save_my_date']);
        expect(trialModules(COMBINATION_PLANS)).toEqual(['save_my_date', 'wishbook', 'gallery']);
    });

    it('never has posts, wall themes or quizzes', () => {
        expect(trialModules([eventPlan('ALL', ['posts', 'theme', 'quiz_polls', 'he_or_she', 'wishlist', 'save_my_date'])])).toEqual(['save_my_date', 'wishlist', 'he_or_she']);
    });

    it('looks only at invitations on sale', () => {
        const invitation = eventPlan('INV', ['save_my_date', 'rsvp']);
        const more = ['save_my_date', 'wishbook'];
        expect(
            trialModules([
                invitation,
                eventPlan('BOOK', ['wishbook']),
                eventPlan('HIDDEN', more, { isPublic: false }),
                eventPlan('OFF', more, { isAssignable: false }),
                eventPlan('NO_PRICE', more, { initialOptions: [] }),
            ]),
        ).toEqual(['save_my_date', 'rsvp']);
        expect(trialModules([])).toEqual([]);
    });
});
