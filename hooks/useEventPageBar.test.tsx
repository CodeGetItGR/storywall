import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { EventDetailResponseDto } from '@/lib/api/types';
import type { FeedPageMode } from '@/lib/feedMode';
import type { InvitationSection } from '@/lib/invitation/sections';

import { useEventPageBar } from './useEventPageBar';

const program = { id: 's-program', type: 'program' } as InvitationSection;
const rsvp = { id: 's-rsvp', type: 'feedRsvp' } as InvitationSection;
const story = { id: 's-story', type: 'feedCover' } as unknown as InvitationSection;

const mocks = vi.hoisted(() => ({
    push: vi.fn(),
    rsvpPrompt: false,
    view: 'invitation' as FeedPageMode,
    nextStep: vi.fn(),
    main: { step: 'share', href: null, run: () => undefined } as const,
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock('@/providers/EventProvider', () => ({ useIsHost: () => false, useActiveMember: () => ({ rsvpId: null }) }));
vi.mock('@/hooks/useModuleReadable', () => ({ useModuleReadable: () => true }));
vi.mock('@/hooks/useRsvpPromptVisible', () => ({ useRsvpPromptVisible: () => mocks.rsvpPrompt }));
vi.mock('@/hooks/useFeedMode', () => ({ useExpectedFeedMode: () => mocks.view }));
vi.mock('@/hooks/useFeedPhase', () => ({ useFeedPhase: () => ({ phase: 'before', now: 0 }) }));
vi.mock('@/hooks/useFeedNextStep', () => ({
    useFeedNextStep: (input: unknown) => {
        mocks.nextStep(input);
        return { main: mocks.main, calendar: { available: false } };
    },
}));
vi.mock('@/hooks/useFeedTop', () => ({ useFeedTop: () => ({ frame: { cover: story, middle: [program], rsvp, feed: [story] } }) }));

const event = {
    id: 'e-1',
    eventType: 'WEDDING',
    status: 'ACTIVE',
    schedule: { startAt: '2099-06-01T18:00:00Z', rsvpDeadline: null },
    sessions: [],
} as unknown as EventDetailResponseDto;

describe('useEventPageBar', () => {
    afterEach(() => {
        cleanup();
        mocks.rsvpPrompt = false;
        mocks.view = 'invitation';
        vi.clearAllMocks();
    });

    it.each(['invitation', 'single'] as const)("lists the invitation's sections in ☰ for a viewer who comes from the %s view", (view) => {
        mocks.view = view;
        const { result } = renderHook(() => useEventPageBar(event));
        expect(result.current.bar.sections).toEqual([program, rsvp]);
        expect(result.current.bar.main).toBe(mocks.main);
    });

    it('leaves them out for a viewer who is on Social Feed', () => {
        mocks.view = 'feed';
        const { result } = renderHook(() => useEventPageBar(event));
        expect(result.current.bar.sections).toEqual([]);
    });

    it("opens the feed's Invitation at a picked section", () => {
        const { result } = renderHook(() => useEventPageBar(event));
        result.current.bar.onSelectSection(program);
        expect(mocks.push).toHaveBeenCalledWith('/events/e-1/feed?view=invitation&section=s-program');
    });

    it("asks for an RSVP while the feed's prompt would", () => {
        mocks.rsvpPrompt = true;
        renderHook(() => useEventPageBar(event));
        expect(mocks.nextStep).toHaveBeenCalledWith(expect.objectContaining({ phase: 'before', isHost: false, rsvpPending: true }));
    });
});
