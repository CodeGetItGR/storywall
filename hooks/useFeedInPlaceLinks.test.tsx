import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useFeedInPlaceLinks } from '@/hooks/useFeedInPlaceLinks';

const call = (link: string | (() => void) | undefined) => (typeof link === 'function' ? link() : undefined);

describe('useFeedInPlaceLinks', () => {
    it("leaves the event's own pages to the caller when there are any", () => {
        expect(renderHook(() => useFeedInPlaceLinks(false, vi.fn())).result.current).toEqual({ date: undefined, place: undefined });
    });

    it('opens the date and the place in their sheets, and has nowhere to change the replies', () => {
        const openPart = vi.fn();
        const { date, place } = renderHook(() => useFeedInPlaceLinks(true, openPart)).result.current;
        for (const link of [date?.settings, date?.schedule, place?.settings, place?.schedule]) call(link);
        expect(openPart.mock.calls).toEqual([['date'], ['date'], ['location'], ['location']]);
        expect([date?.rsvp, place?.rsvp]).toEqual([undefined, undefined]);
    });

    it('stays the same while nothing changes', () => {
        const openPart = vi.fn();
        const { result, rerender } = renderHook(() => useFeedInPlaceLinks(true, openPart));
        const first = result.current;
        rerender();
        expect(result.current).toBe(first);
    });
});
