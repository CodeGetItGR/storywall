import { describe, expect, it } from 'vitest';

import type { EventSessionResponseDto } from '@/lib/api/types';
import { scheduleValues } from '@/lib/designs/values/schedule';
import { feedScheduleDays } from '@/lib/feedSchedule';

const WORDS = { heading: { el: 'Το πρόγραμμα', en: 'The schedule' } };
const session = (id: string, startAt: string, more: Partial<EventSessionResponseDto> = {}): EventSessionResponseDto => ({
    id,
    eventId: 'event',
    title: `Μέρος ${id}`,
    description: null,
    startAt,
    endAt: null,
    locationName: null,
    mapsUrl: null,
    locationAddress: null,
    displayOrder: 0,
    isMain: false,
    isSecondary: false,
    rsvpEnabled: false,
    createdAt: startAt,
    deletedAt: null,
    ...more,
});
const BEFORE = '2027-05-01T12:00:00+03:00';
const SCHEDULE = {
    startAt: '2027-05-09T17:00:00Z',
    endAt: null,
    timezone: 'Europe/Athens',
    coverageEndsAt: null,
    projectedCoverage: null,
    rsvpDeadline: null,
};
const daysOf = (sessions: EventSessionResponseDto[], now = BEFORE) => feedScheduleDays({ schedule: SCHEDULE, sessions }, new Date(now));
const itemsOf = (sessions: EventSessionResponseDto[], { now = BEFORE, lang = 'el' as 'el' | 'en' } = {}) =>
    scheduleValues(daysOf(sessions, now), WORDS, lang).items.map(({ id, texts, now: isNow }) => ({
        id,
        isNow,
        ...Object.fromEntries(Object.entries(texts).map(([name, { shown }]) => [name, shown])),
    }));

describe('scheduleValues', () => {
    it('gives each item its hour on the clock at the event’s place, its title and its place', () => {
        const sessions = [
            session('a', '2027-05-09T17:00:00Z', { locationName: 'Ξωκλήσι' }),
            // Another place, and none.
            session('b', '2027-05-09T18:30:00Z'),
        ];
        expect(itemsOf(sessions)).toMatchObject([
            { id: 'a', time: '20:00', title: 'Μέρος a', place: 'Ξωκλήσι' },
            { id: 'b', time: '21:30', title: 'Μέρος b', place: '' },
        ]);
    });

    it('says the day once for each of several days', () => {
        const sessions = [
            session('a', '2027-05-08T17:00:00Z'),
            session('b', '2027-05-09T09:00:00Z'),
            // Half an hour after midnight in Athens, and still the 9th in UTC.
            session('c', '2027-05-09T21:30:00Z'),
            session('d', '2027-05-10T18:00:00Z'),
        ];
        const daysIn = (lang: 'el' | 'en') => itemsOf(sessions, { lang }).map((item) => (item as { day?: string }).day);
        expect(daysIn('el')).toEqual(['Σάββατο 8 Μαΐου', 'Κυριακή 9 Μαΐου', 'Δευτέρα 10 Μαΐου', '']);
        expect(daysIn('en').map((day) => day?.replace(',', ''))).toEqual(['Saturday 8 May', 'Sunday 9 May', 'Monday 10 May', '']);
    });

    it('says no day when all of it is on one', () => {
        const sessions = [session('a', '2027-05-09T09:00:00Z'), session('b', '2027-05-09T17:00:00Z')];
        expect(itemsOf(sessions)).toMatchObject([{ day: '' }, { day: '' }]);
    });

    it('marks what is under way', () => {
        const sessions = [session('a', '2027-05-09T17:00:00Z'), session('b', '2027-05-09T18:00:00Z'), session('c', '2027-05-09T19:00:00Z')];
        expect(itemsOf(sessions, { now: '2027-05-09T18:20:00Z' }).map(({ isNow }) => isNow)).toEqual([false, true, false]);
        expect(itemsOf(sessions).map(({ isNow }) => isNow)).toEqual([false, false, false]);
    });

    it('has the design’s own words in the guest’s language', () => {
        expect(scheduleValues([], WORDS, 'el')).toEqual({ texts: { heading: { shown: 'Το πρόγραμμα' } }, items: [] });
        expect(scheduleValues([], WORDS, 'en').texts.heading.shown).toBe('The schedule');
    });
});
