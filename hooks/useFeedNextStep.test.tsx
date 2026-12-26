import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { EventDetailResponseDto } from '@/lib/api/types';

import { useFeedNextStep } from './useFeedNextStep';

const mocks = vi.hoisted(() => ({ openPostImagePicker: vi.fn(), share: vi.fn(), wishes: 0, shareAvailable: true }));

vi.mock('@/providers/composer/ComposerContext', () => ({
    useComposer: () => ({ canComposePost: true, openPostImagePicker: mocks.openPostImagePicker }),
}));
vi.mock('@/hooks/useInviteShare', () => ({ useInviteShare: () => ({ available: mocks.shareAvailable, copied: false, share: mocks.share }) }));
vi.mock('@/hooks/useWishbook', () => ({
    useMyWishes: (eventId: string | null) => ({ data: eventId ? { pages: [{ page: { totalElements: mocks.wishes } }] } : undefined }),
}));

const event = {
    id: 'e-1',
    status: 'ACTIVE',
    title: 'Wedding',
    modules: [{ moduleKey: 'wishbook', isAvailable: true }],
    schedule: { startAt: '2026-07-04T15:00:00Z', endAt: null, timezone: 'Europe/Athens' },
    sessions: [],
    location: { name: 'Church', address: null },
} as unknown as EventDetailResponseDto;

type Input = Parameters<typeof useFeedNextStep>[0];

function main(input: Partial<Input>) {
    return renderHook(() => useFeedNextStep({ event, phase: 'before', isHost: false, rsvpPending: false, ...input })).result.current.main;
}

describe('useFeedNextStep', () => {
    afterEach(() => {
        vi.clearAllMocks();
        mocks.wishes = 0;
        mocks.shareAvailable = true;
    });

    it('links RSVP to the RSVP page', () => {
        expect(main({ rsvpPending: true })).toMatchObject({ step: 'rsvp', href: '/events/e-1/tools/rsvp' });
    });

    it('opens Add to calendar once the guest has replied', () => {
        const step = main({});
        expect(step).toMatchObject({ step: 'calendar', href: null });
        expect(step?.run).toBeTypeOf('function');
    });

    it("shares the host's invite link before the day", () => {
        main({ isHost: true })?.run?.();
        expect(mocks.share).toHaveBeenCalledOnce();
    });

    it("opens the post composer's photo picker on the day", () => {
        const step = main({ phase: 'day' });
        expect(step?.step).toBe('photo');
        step?.run?.();
        expect(mocks.openPostImagePicker).toHaveBeenCalledOnce();
    });

    it('asks a guest for a wish after the day, then a photo once they have left one', () => {
        expect(main({ phase: 'after' })).toMatchObject({ step: 'wish', href: '/events/e-1/tools/wishbook' });
        mocks.wishes = 1;
        expect(main({ phase: 'after' })?.step).toBe('photo');
    });

    it("gives hosts a photo after the day, since they don't write wishes", () => {
        expect(main({ phase: 'after', isHost: true })?.step).toBe('photo');
    });

    it('has no step until the phase is known', () => {
        expect(main({ phase: null })).toBeNull();
    });
});
