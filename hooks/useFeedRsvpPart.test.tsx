import { renderHook } from '@testing-library/react';
import { isValidElement, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FeedRsvpBlock } from '@/components/feed/layout/FeedRsvpBlock';
import { LazyInvitationRsvpPicture, LazyMemberInvitationRsvp } from '@/components/feed/rsvp/LazyInvitationRsvp';
import { useFeedRsvpPart } from '@/hooks/useFeedRsvpPart';
import type { EventDetailResponseDto } from '@/lib/api/types';

const vendor = vi.hoisted(() => ({ value: { data: null as unknown, isLoading: false } }));
vi.mock('@/hooks/useVendors', () => ({ useMyVendorRole: () => vendor.value }));

const PASSED = '2020-01-01T00:00:00Z';
const eventWith = (rsvpDeadline: string | null = null) => ({ id: 'e1', schedule: { rsvpDeadline } }) as unknown as EventDetailResponseDto;

const base = {
    event: eventWith(),
    isHost: false,
    isRoleLoading: false,
    available: true,
    memberId: 'm1',
    rsvpId: null as string | null,
    invitation: true,
    prompts: true,
};

type Drawn = ReactElement<Record<string, unknown>> | null;
function draw(over: Partial<typeof base> = {}) {
    const { rsvp, guestRsvp } = renderHook(() => useFeedRsvpPart({ ...base, ...over })).result.current;
    return { rsvp: rsvp as Drawn, guestRsvp: guestRsvp as Drawn };
}

beforeEach(() => {
    vendor.value = { data: null, isLoading: false };
});

describe('useFeedRsvpPart on an invitation', () => {
    it('gives a guest the form, and keeps it for their answer', () => {
        expect(draw().rsvp?.type).toBe(LazyMemberInvitationRsvp);
        const answered = draw({ rsvpId: 'r1', prompts: false }).rsvp;
        expect(answered?.type).toBe(LazyMemberInvitationRsvp);
        expect(answered?.props).toMatchObject({ rsvpId: 'r1', closed: false });
    });

    it('tells a guest who missed the date that replies are closed, and keeps an answer', () => {
        const missed = draw({ event: eventWith(PASSED), prompts: false }).rsvp;
        expect(missed?.type).toBe(LazyInvitationRsvpPicture);
        expect(missed?.props.closed).toBe(true);
        expect(draw({ event: eventWith(PASSED), rsvpId: 'r1', prompts: false }).rsvp?.props.closed).toBe(true);
    });

    it('gives a host the form with the note, and the preview the form without it', () => {
        const { rsvp, guestRsvp } = draw({ isHost: true, prompts: false });
        expect(rsvp?.type).toBe(LazyInvitationRsvpPicture);
        expect(rsvp?.props.note).toBe(true);
        expect(guestRsvp?.type).toBe(LazyInvitationRsvpPicture);
        expect(guestRsvp?.props.note).toBeFalsy();
    });

    it('gives nothing to a vendor, while the role loads, or with RSVP off', () => {
        vendor.value = { data: { vendorType: 'MUSIC' }, isLoading: false };
        expect(draw().rsvp).toBeNull();
        vendor.value = { data: undefined, isLoading: true };
        expect(draw().rsvp).toBeNull();
        vendor.value = { data: null, isLoading: false };
        expect(draw({ isRoleLoading: true }).rsvp).toBeNull();
        expect(draw({ available: false, prompts: false })).toEqual({ rsvp: null, guestRsvp: null });
    });
});

describe('useFeedRsvpPart without Save my date', () => {
    it('keeps the strip, only while the guest is asked', () => {
        const { rsvp, guestRsvp } = draw({ invitation: false });
        expect(rsvp?.type).toBe(FeedRsvpBlock);
        expect(isValidElement(guestRsvp)).toBe(true);
        expect(guestRsvp?.type).toBe(FeedRsvpBlock);
        expect(draw({ invitation: false, prompts: false }).rsvp).toBeNull();
        expect(draw({ invitation: false, isHost: true, prompts: false }).rsvp).toBeNull();
    });
});
