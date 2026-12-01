import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FEED_VENDORS } from '@/components/feed/modules/feedVendorsFixtures';
import { useFeedVendorsBlock } from '@/hooks/useFeedVendorsBlock';
import type { EventDetailResponseDto } from '@/lib/api/types';

const calls = vi.hoisted(() => ({ clicks: [] as string[], asked: [] as [string, string][] }));

vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => () => ({ name: 'Vendors' }) }));
vi.mock('@/hooks/useVendorList', () => ({
    useVendorList: () => ({ vendors: FEED_VENDORS, isLoading: false, openVendor: (vendor: { id: string }) => calls.clicks.push(vendor.id) }),
}));
vi.mock('@/hooks/useAskDates', () => ({
    useAskDates: () => ({ target: null, openForVendor: (id: string, name: string) => calls.asked.push([id, name]) }),
}));

const event = { id: 'e1', eventType: 'WEDDING' } as EventDetailResponseDto;

beforeEach(() => {
    calls.clicks = [];
    calls.asked = [];
});

describe('useFeedVendorsBlock', () => {
    it("gives the module's name and the listed vendors, none opened", () => {
        const { result } = renderHook(() => useFeedVendorsBlock(event));
        expect(result.current).toMatchObject({ name: 'Vendors', vendors: FEED_VENDORS, loading: false, opened: null });
    });

    it('opens and closes one vendor', () => {
        const { result } = renderHook(() => useFeedVendorsBlock(event));
        act(() => result.current.open(FEED_VENDORS[1]));
        expect(result.current.opened?.id).toBe('ven-bloom');
        act(() => result.current.close());
        expect(result.current.opened).toBeNull();
    });

    it('counts a link click as the Vendors page does', () => {
        const { result } = renderHook(() => useFeedVendorsBlock(event));
        result.current.onOpenLink(FEED_VENDORS[0]);
        expect(calls.clicks).toEqual(['ven-lens']);
    });

    it("closes the card when a partner's ask opens, so one sheet shows at a time", () => {
        const { result } = renderHook(() => useFeedVendorsBlock(event));
        act(() => result.current.open(FEED_VENDORS[0]));
        act(() => result.current.onAsk(FEED_VENDORS[0]));
        expect(result.current.opened).toBeNull();
        expect(calls.asked).toEqual([['ven-lens', 'Lens & Light']]);
    });
});
