import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useFeedPhaseParts } from '@/hooks/useFeedPhaseParts';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { FeedBar } from '@/lib/feedBar';
import type { FeedFrame } from '@/lib/feedLayout';
import type { FeedPageMode } from '@/lib/feedMode';
import type { InvitationSection } from '@/lib/invitation/sections';

const mocks = vi.hoisted(() => ({ publish: vi.fn<(bar: FeedBar | null) => void>() }));

vi.mock('@/hooks/useFeedBar', () => ({ usePublishFeedBar: mocks.publish }));
vi.mock('@/hooks/useFeedNextStep', () => ({ useFeedNextStep: () => ({ main: null, calendar: null }) }));
vi.mock('@/hooks/useFeedPhase', () => ({ useFeedPhase: () => ({ phase: 'before', now: 0 }) }));
vi.mock('@/hooks/useFeedPhaseCard', () => ({ useFeedPhaseCard: () => ({ card: null, promptText: null }) }));
vi.mock('@/hooks/useFeedSectionJump', () => ({ useFeedSectionJump: () => vi.fn() }));
vi.mock('@/lib/eventLifecycle', () => ({ isEventEnded: () => false }));
vi.mock('@/providers/ComposerProvider', () => ({ useComposer: () => ({ canComposePost: true }) }));

const EVENT = { id: 'e-1', eventType: 'WEDDING' } as EventDetailResponseDto;
const program = { id: 's-program', type: 'program' } as InvitationSection;
const rsvp = { id: 's-rsvp', type: 'feedRsvp' } as InvitationSection;
const frame = { middle: [program], rsvp, feed: [] } as unknown as FeedFrame;
const noop = () => undefined;

const column = { left: 100, width: 700 };

function publishedBar(pageMode: FeedPageMode, hasSocialFeed: boolean, event = EVENT): FeedBar | null | undefined {
    renderHook(() =>
        useFeedPhaseParts({
            event,
            isHost: false,
            rsvpPending: false,
            pageMode,
            mode: hasSocialFeed && pageMode !== 'single' ? pageMode : null,
            selectMode: noop,
            frame,
            editing: false,
            canEdit: false,
            startEditing: noop,
            hasSocialFeed,
            column,
        }),
    );
    return mocks.publish.mock.lastCall?.[0];
}

describe('useFeedPhaseParts', () => {
    afterEach(() => vi.clearAllMocks());

    // Owner, 2026-12-27: Social Feed's ☰ is its own, with nothing in it that opens the Invitation.
    it("lists the invitation's sections in ☰ on the Invitation and the one page, not on Social Feed", () => {
        expect(publishedBar('invitation', true)?.sections).toEqual([program, rsvp]);
        expect(publishedBar('single', false)?.sections).toEqual([program, rsvp]);
        expect(publishedBar('feed', true)?.sections).toEqual([]);
    });

    // Owner, 2026-12-27: no music on the Invitation. Social Feed keeps it.
    it('leaves the playlist out of ☰ on the Invitation only', () => {
        expect(publishedBar('invitation', true)?.showsPlaylist).toBe(false);
        expect(publishedBar('feed', true)?.showsPlaylist).toBe(true);
        expect(publishedBar('single', false)?.showsPlaylist).toBe(true);
    });

    // Owner, 2026-12-29: the bar shows on a computer on the Invitation and Social Feed, and the switch goes to the sidebar.
    it('shows on a computer on the Invitation and Social Feed, not on the one page', () => {
        expect(publishedBar('invitation', true)?.desktopSpan).toBe(column);
        expect(publishedBar('feed', true)?.desktopSpan).toBe(column);
        expect(publishedBar('single', false)?.desktopSpan).toBeNull();
    });

    it('carries the switch for the sidebar where the page has one', () => {
        expect(publishedBar('feed', true)?.modeSwitch).toEqual({ mode: 'feed', onSelect: noop });
        expect(publishedBar('invitation', false)?.modeSwitch).toBeNull();
    });

    it('publishes no bar on an unpaid event, whose invitation has a bar of its own', () => {
        expect(publishedBar('invitation', false, { ...EVENT, status: 'DRAFT' })).toBeNull();
    });

    it('keeps it on an event with no Social Feed, where ☰ is the only way to the page', () => {
        expect(publishedBar('invitation', false)?.showsPlaylist).toBe(true);
    });
});
