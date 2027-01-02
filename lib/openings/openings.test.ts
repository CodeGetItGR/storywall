import { describe, expect, it } from 'vitest';

import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { NO_OPENING, OPENING_SINCE, openingOf } from '@/lib/openings/openings';

const OLD = '2026-05-01T09:00:00Z';

describe('openingOf', () => {
    it("uses the host's choice, for old and new events", () => {
        expect(openingOf('envelope', OLD)).toBe('envelope');
        expect(openingOf(NO_OPENING, OPENING_SINCE)).toBeNull();
    });

    it('gives new events the envelope and older ones none', () => {
        expect(openingOf(null, OPENING_SINCE)).toBe('envelope');
        expect(openingOf(null, OLD)).toBeNull();
    });

    it('gives none when the creation date is not known', () => {
        expect(openingOf(null, null)).toBeNull();
        expect(openingOf(null, '')).toBeNull();
    });

    it('gives the envelope for a choice this version does not know', () => {
        expect(openingOf('scratch-card', OLD)).toBe('envelope');
    });

    // The signed-out page only gets the creation date of events newer than EVERY_SECTION_SINCE (lib/publicFeed.ts).
    it('never starts before the ready invitations', () => {
        expect(Date.parse(OPENING_SINCE)).toBeGreaterThanOrEqual(Date.parse(EVERY_SECTION_SINCE));
    });
});
