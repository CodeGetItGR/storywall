import { describe, expect, it } from 'vitest';

import type { EventDetailResponseDto } from '@/lib/api/types';
import { decideOpening, eventDayHasPassed, type OpeningVisit } from '@/lib/openings/openingRules';

const FIRST_VISIT: OpeningVisit = {
    opening: 'envelope',
    invitation: true,
    isHost: false,
    settled: true,
    seen: false,
    dayPassed: false,
    linked: false,
};

const decide = (changes: Partial<OpeningVisit> = {}) => decideOpening({ ...FIRST_VISIT, ...changes });

describe('decideOpening', () => {
    it("plays on a guest's first visit", () => {
        expect(decide()).toBe('play');
    });

    it.each<[string, Partial<OpeningVisit>]>([
        ['on Social Feed or in edit mode', { invitation: false }],
        ['for hosts and co-hosts', { isHost: true }],
        ['on an event without one', { opening: null }],
        ['once this device has seen it', { seen: true }],
        ['after the event day', { dayPassed: true }],
        ['on a link to a section or a post', { linked: true }],
    ])('does not play %s', (_when, changes) => {
        expect(decide(changes)).toBe('no');
    });

    it('waits until the browser has looked whether it was seen', () => {
        expect(decide({ seen: undefined })).toBe('wait');
    });

    it('waits for the role and the saved layout', () => {
        expect(decide({ settled: false })).toBe('wait');
        expect(decide({ settled: false, opening: null })).toBe('wait');
    });

    it('never holds a page that cannot have it', () => {
        expect(decide({ seen: undefined, opening: null })).toBe('no');
        expect(decide({ seen: undefined, isHost: true })).toBe('no');
        expect(decide({ settled: false, isHost: true })).toBe('no');
        expect(decide({ settled: false, seen: true })).toBe('no');
        expect(decide({ settled: false, dayPassed: true })).toBe('no');
    });
});

describe('eventDayHasPassed', () => {
    const event = (startAt: string | null) =>
        ({ schedule: { startAt, timezone: 'Europe/Athens' }, sessions: [] }) as unknown as EventDetailResponseDto;

    it("counts the day in the event's time zone", () => {
        // 22:30 UTC on the 4th is already the 5th in Athens.
        const party = event('2026-07-04T15:00:00Z');
        expect(eventDayHasPassed(party, Date.parse('2026-07-04T20:00:00Z'))).toBe(false);
        expect(eventDayHasPassed(party, Date.parse('2026-07-04T22:30:00Z'))).toBe(true);
    });

    it('never passes without a date', () => {
        expect(eventDayHasPassed(event(null), Date.parse('2030-01-01T00:00:00Z'))).toBe(false);
    });
});
