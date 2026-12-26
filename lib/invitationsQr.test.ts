import { describe, expect, it } from 'vitest';

import type { EventDetailResponseDto } from '@/lib/api/types';
import { guestChoiceRows, guestsSeeInvitation } from '@/lib/invitationsQr';

describe('guestChoiceRows', () => {
    it('lists invitation, upload, wish and join in scan-page order', () => {
        expect(guestChoiceRows({ takesGuests: true, showInvitation: true, uploads: true, wishes: true })).toEqual(['invitation', 'upload', 'wish', 'join']);
    });

    it('lists only what the event offers', () => {
        expect(guestChoiceRows({ takesGuests: true, showInvitation: false, uploads: false, wishes: true })).toEqual(['wish', 'join']);
    });

    it('leaves join out where nobody can join', () => {
        expect(guestChoiceRows({ takesGuests: false, showInvitation: true, uploads: false, wishes: false })).toEqual(['invitation']);
    });
});

// The scan page's rule (offersInvitation on GET /api/qr/{token}).
describe('guestsSeeInvitation', () => {
    const NOW = Date.parse('2026-12-22T12:00:00Z');
    const event = (isAvailable: boolean, coverageEndsAt: string | null) =>
        ({ modules: [{ moduleKey: 'save_my_date', isAvailable }], schedule: { coverageEndsAt } }) as unknown as EventDetailResponseDto;

    it('is true while the event has the invitation and its paid time runs', () => {
        expect(guestsSeeInvitation(event(true, '2027-06-15T00:00:00Z'), NOW)).toBe(true);
    });

    it('is false without the invitation, after the paid time, and before it starts', () => {
        expect(guestsSeeInvitation(event(false, '2027-06-15T00:00:00Z'), NOW)).toBe(false);
        expect(guestsSeeInvitation(event(true, '2026-12-01T00:00:00Z'), NOW)).toBe(false);
        expect(guestsSeeInvitation(event(true, null), NOW)).toBe(false);
    });
});
