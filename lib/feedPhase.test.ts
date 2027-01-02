import { describe, expect, it } from 'vitest';

import { feedNextStep, feedPhase, feedPhaseCard, type NextStepInput, type PhaseCardInput, phaseCardTwin } from '@/lib/feedPhase';

// A wedding on 2026-07-04 in Athens (UTC+3 in summer).
const event = {
    schedule: { startAt: '2026-07-04T15:00:00Z', timezone: 'Europe/Athens' },
    sessions: [],
} as unknown as Parameters<typeof feedPhase>[0];

describe('feedPhase', () => {
    it('is before the day until midnight in the event time zone', () => {
        expect(feedPhase(event, new Date('2026-07-03T20:59:00Z'))).toBe('before');
    });

    it('is the day from midnight in the event time zone', () => {
        expect(feedPhase(event, new Date('2026-07-03T21:00:00Z'))).toBe('day');
        expect(feedPhase(event, new Date('2026-07-04T20:00:00Z'))).toBe('day');
    });

    it('stays the day until 06:00 the next morning', () => {
        expect(feedPhase(event, new Date('2026-07-05T02:59:00Z'))).toBe('day');
        expect(feedPhase(event, new Date('2026-07-05T03:00:00Z'))).toBe('after');
    });

    it('is after on later days', () => {
        expect(feedPhase(event, new Date('2026-07-06T01:00:00Z'))).toBe('after');
    });

    it('is before for an event without a date', () => {
        const undated = { schedule: { startAt: null, timezone: null }, sessions: [] } as unknown as Parameters<typeof feedPhase>[0];
        expect(feedPhase(undated, new Date('2030-01-01T00:00:00Z'))).toBe('before');
    });
});

const ALL = { calendar: true, photo: true, wish: true, share: true };

function step(input: Partial<NextStepInput>) {
    return feedNextStep({ phase: 'before', isHost: false, rsvpPending: false, hasWished: false, can: ALL, ...input });
}

describe('feedNextStep', () => {
    it('asks a guest to RSVP before the day, then to save the date', () => {
        expect(step({ rsvpPending: true })).toBe('rsvp');
        expect(step({ rsvpPending: false })).toBe('calendar');
    });

    it('gives hosts Share before the day', () => {
        expect(step({ isHost: true, rsvpPending: true })).toBe('share');
    });

    it('falls back to the calendar when the host has no invite link', () => {
        expect(step({ isHost: true, can: { ...ALL, share: false } })).toBe('calendar');
    });

    it('is Add photo on the day, for hosts too', () => {
        expect(step({ phase: 'day' })).toBe('photo');
        expect(step({ phase: 'day', isHost: true })).toBe('photo');
    });

    it('asks for a wish after the day until the guest has left one, then a photo', () => {
        expect(step({ phase: 'after' })).toBe('wish');
        expect(step({ phase: 'after', hasWished: true })).toBe('photo');
    });

    it('skips a step the viewer cannot take', () => {
        expect(step({ phase: 'after', can: { ...ALL, wish: false } })).toBe('photo');
        expect(step({ can: { ...ALL, calendar: false } })).toBe('photo');
    });

    it('is null when no step is left', () => {
        expect(step({ phase: 'day', can: { calendar: false, photo: false, wish: false, share: false } })).toBeNull();
    });
});

function card(input: Partial<PhaseCardInput>) {
    return feedPhaseCard({
        phase: 'before',
        rsvpPending: false,
        hasUpcomingSessions: false,
        hasSessionsToday: false,
        hasPhotoPrompt: false,
        galleryAvailable: false,
        photoCount: 0,
        wishbookAvailable: false,
        ...input,
    });
}

describe('feedPhaseCard', () => {
    it('shows RSVP before the day, then the schedule once replied', () => {
        expect(card({ rsvpPending: true, hasUpcomingSessions: true })).toBe('rsvp');
        expect(card({ hasUpcomingSessions: true })).toBe('schedule');
        expect(card({})).toBeNull();
    });

    it('shows now and next on the day, or the photo prompt without a schedule', () => {
        expect(card({ phase: 'day', hasSessionsToday: true, hasPhotoPrompt: true })).toBe('nowNext');
        expect(card({ phase: 'day', hasPhotoPrompt: true })).toBe('photoPrompt');
        expect(card({ phase: 'day' })).toBeNull();
    });

    it('shows the gallery after the day, or the wishbook without photos', () => {
        expect(card({ phase: 'after', galleryAvailable: true, photoCount: 3, wishbookAvailable: true })).toBe('gallery');
        expect(card({ phase: 'after', galleryAvailable: true, photoCount: 0, wishbookAvailable: true })).toBe('wishbook');
        expect(card({ phase: 'after', galleryAvailable: false, wishbookAvailable: true })).toBe('wishbook');
        expect(card({ phase: 'after' })).toBeNull();
    });

    it('keeps the gallery while its photos load', () => {
        expect(card({ phase: 'after', galleryAvailable: true, photoCount: null, wishbookAvailable: true })).toBe('gallery');
    });
});

describe('phaseCardTwin', () => {
    it('names the host Feed section the card already shows', () => {
        expect(phaseCardTwin('schedule')).toBe('feedSchedule');
        expect(phaseCardTwin('nowNext')).toBe('feedSchedule');
        expect(phaseCardTwin('photoPrompt')).toBe('feedPrompt');
        expect(phaseCardTwin('gallery')).toBeNull();
        expect(phaseCardTwin(null)).toBeNull();
    });
});
