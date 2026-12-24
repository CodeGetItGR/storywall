import { describe, expect, it } from 'vitest';

import type { EventDetailResponseDto, RsvpResponseDto, RsvpSessionResponsResponseDto } from '@/lib/api/types';
import { invitationRsvpView, memberRsvpSessions, rsvpDeadlineLine, savedRsvpValues } from '@/lib/invitationRsvp';

const guest = { available: true, role: 'guest', replied: false, closed: false } as const;

describe('invitationRsvpView', () => {
    it.each([
        ['a guest who has to reply', {}, 'form'],
        ['a guest who replied', { replied: true }, 'answer'],
        ['a guest who missed the date', { closed: true }, 'closed'],
        ['a guest who replied before the date', { replied: true, closed: true }, 'answer'],
        ['a host', { role: 'host' }, 'locked'],
        ['a host, after the date', { role: 'host', closed: true }, 'closed'],
        ["a host's own reply", { role: 'host', replied: true }, 'locked'],
        ['a vendor', { role: 'vendor' }, 'none'],
        ['someone whose role is still loading', { role: null }, 'none'],
        ['RSVP off', { available: false }, 'none'],
    ] as const)('for %s', (_who, input, view) => {
        expect(invitationRsvpView({ ...guest, ...input })).toBe(view);
    });
});

const session = (id: string, over = {}) => ({ id, title: id, displayOrder: 0, rsvpEnabled: true, startAt: null, deletedAt: null, ...over });

function eventWith(sessions: unknown[], modules = ['rsvp', 'schedule']) {
    return {
        id: 'e1',
        title: 'Maria & Nikos',
        eventType: 'WEDDING',
        modules: modules.map((moduleKey) => ({ moduleKey, isAvailable: true, isEnabled: true })),
        schedule: { startAt: '2027-06-01T15:00:00Z', timezone: 'Europe/Athens', rsvpDeadline: null },
        location: { name: null, address: null },
        coverMedia: null,
        sessions,
    } as unknown as EventDetailResponseDto;
}

describe('memberRsvpSessions', () => {
    it("asks about the sessions with RSVP on, in the host's order", () => {
        const event = eventWith([
            session('party', { displayOrder: 2, startAt: '2027-06-01T18:00:00Z' }),
            session('ceremony', { displayOrder: 1, startAt: '2027-06-01T15:00:00Z' }),
            session('brunch', { rsvpEnabled: false }),
            session('gone', { deletedAt: '2027-01-01T00:00:00Z' }),
        ]);
        expect(memberRsvpSessions(event, 'en')).toEqual([
            { id: 'ceremony', title: 'ceremony', when: '18:00' },
            { id: 'party', title: 'party', when: '21:00' },
        ]);
    });

    it('asks about none without the schedule', () => {
        expect(memberRsvpSessions(eventWith([session('ceremony')], ['rsvp']), 'en')).toEqual([]);
    });
});

describe('savedRsvpValues', () => {
    const rsvp = { attendanceStatus: 'ATTENDING', adultCount: 3, childCount: 1, notes: 'Vegan' } as RsvpResponseDto;

    it("reads the guest's reply, with answers for the sessions still asked about", () => {
        const responses = [
            { eventSessionId: 'a', isAttending: false },
            { eventSessionId: 'old', isAttending: true },
        ] as RsvpSessionResponsResponseDto[];
        expect(savedRsvpValues(rsvp, responses, [{ id: 'a', title: 'A', when: '' }])).toEqual({
            attending: true,
            adultCount: 3,
            childCount: 1,
            notes: 'Vegan',
            sessionAnswers: [{ sessionId: 'a', attending: false }],
        });
    });

    it('starts a declined reply from one adult, ready to change', () => {
        expect(savedRsvpValues({ ...rsvp, attendanceStatus: 'DECLINED', adultCount: 0, childCount: 0, notes: null }, [], [])).toEqual({
            attending: false,
            adultCount: 1,
            childCount: 0,
            notes: '',
            sessionAnswers: [],
        });
    });
});

describe('rsvpDeadlineLine', () => {
    it("names the day on the event's own clock", () => {
        expect(rsvpDeadlineLine('2027-05-31T22:30:00Z', 'Europe/Athens', 'en')).toBe('Please reply by June 1');
        expect(rsvpDeadlineLine('2027-05-31T10:00:00Z', 'Europe/Athens', 'el')).toBe('Απαντήστε έως 31 Μαΐου');
    });

    it('says nothing without a date', () => {
        expect(rsvpDeadlineLine(null, 'Europe/Athens', 'en')).toBeNull();
    });
});
