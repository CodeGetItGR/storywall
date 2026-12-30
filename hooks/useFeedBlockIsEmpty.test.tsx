import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedBlockIsEmpty } from '@/hooks/useFeedBlockIsEmpty';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { FEED_MODULE_KEYS, type FeedModuleKey } from '@/lib/invitation/sections';

const mocks = vi.hoisted(() => ({ mode: 'standard' }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock('@/hooks/useInvitationGift', () => ({ useInvitationGift: () => ({ account: null, loading: false }) }));
vi.mock('@/hooks/useVendors', () => ({ useMyVendorRole: () => ({ data: null }) }));
vi.mock('@/providers/EventProvider', () => ({ useIsHost: () => true, useContentAccessMode: () => mocks.mode }));

const event = { id: 'e1', modules: [] } as unknown as EventDetailResponseDto;

function leftOut(): FeedModuleKey[] {
    const { result } = renderHook(() => useFeedBlockIsEmpty(event, { enabled: true, signedOut: false, preview: false }));
    return FEED_MODULE_KEYS.filter((key) => result.current(feedModuleSection(key)));
}

beforeEach(() => {
    mocks.mode = 'standard';
});

describe('useFeedBlockIsEmpty', () => {
    it('keeps every module block for a host', () => {
        expect(leftOut()).toEqual([]);
    });

    it('leaves out, in the demo, the blocks whose tools it has no page for', () => {
        mocks.mode = 'demoVisitor';
        expect(leftOut()).toEqual(['he_or_she', 'quiz_polls']);
    });
});
