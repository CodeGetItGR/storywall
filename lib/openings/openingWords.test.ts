import { describe, expect, it } from 'vitest';

import type { EventDetailResponseDto } from '@/lib/api/types';
import { openingWords } from '@/lib/openings/openingWords';

const event = (startAt: string | null) =>
    ({
        title: 'Μαρία & Γιώργος',
        eventType: 'WEDDING',
        schedule: { startAt, timezone: 'Europe/Athens' },
        sessions: [],
    }) as unknown as EventDetailResponseDto;

describe('openingWords', () => {
    it("writes the event day in its own time zone, in the page's language", () => {
        // 22:30 UTC on the 28th is the 29th in Athens.
        const wedding = event('2027-08-28T22:30:00Z');
        expect(openingWords(wedding, 'el').date).toBe('Κυριακή 29 Αυγούστου 2027');
        expect(openingWords(wedding, 'en').date).toBe('Sunday, 29 August 2027');
    });

    it('leaves the date out without one', () => {
        expect(openingWords(event(null), 'el')).toEqual({
            title: 'Μαρία & Γιώργος',
            mark: { kind: 'initials', first: 'Μ', second: 'Γ' },
            date: null,
        });
    });
});
