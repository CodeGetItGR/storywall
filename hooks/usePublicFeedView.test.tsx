import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { usePublicFeedView } from '@/hooks/usePublicFeedView';
import type { PublicFeedDto, QrLinkResolutionDto } from '@/lib/api/types';

vi.mock('@/hooks/useFeedTop', () => ({ useFeedTop: () => ({ frame: { middle: [] } }) }));
vi.mock('@/hooks/useFeedPageTheme', () => ({ useFeedPageTheme: (event: unknown) => event }));
vi.mock('@/hooks/useFeedSectionName', () => ({ useFeedSectionName: () => ({ sectionName: () => '' }) }));
vi.mock('@/hooks/useInvitationVisit', () => ({ useInvitationVisit: () => undefined }));
vi.mock('@/hooks/useMinuteClock', () => ({ useMinuteClock: () => null }));
vi.mock('@/hooks/usePublicFeedRsvp', () => ({ usePublicFeedRsvp: () => ({ view: 'none' }) }));

const feed = {
    layout: null,
    event: {
        eventType: 'GENDER_REVEAL',
        title: 'Reveal',
        timezone: 'Europe/Athens',
        startAt: null,
        rsvp: null,
        cover: null,
        location: {},
        sessions: null,
    },
    description: null,
    endAt: null,
    wallTheme: null,
    imageUrls: {},
    rsvpOpen: false,
    modules: ['save_my_date', 'he_or_she'],
} as unknown as PublicFeedDto;
const resolution = { status: 'ACTIVE', targetType: 'EVENT_JOIN', eventId: 'e1' } as QrLinkResolutionDto;

function guestVote(page: { inviteToken: string | null; demoJoinHref?: string }) {
    return renderHook(() => usePublicFeedView({ token: 'join', feed, resolution, ...page })).result.current.guestVote;
}

describe('usePublicFeedView', () => {
    it('takes Boy or Girl? votes itself only where nobody can join', () => {
        expect(guestVote({ inviteToken: null })).toEqual({ token: 'join', eventId: 'e1' });
        expect(guestVote({ inviteToken: 'invite' })).toBeNull();
        expect(guestVote({ inviteToken: null, demoJoinHref: '/demo/invite' })).toBeNull();
    });
});
