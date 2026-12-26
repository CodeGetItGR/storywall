import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedModeSwitchTip } from '@/hooks/useFeedModeSwitchTip';
import { MODE_SWITCH_TIP_SEEN_KEY } from '@/lib/feedMode';
import { EDITOR_TOUR_DELAY_MS } from '@/lib/invitation/editorTour';

describe('useFeedModeSwitchTip', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        localStorage.removeItem(MODE_SWITCH_TIP_SEEN_KEY);
    });
    afterEach(() => vi.useRealTimers());

    it('lights the switch a moment after it first shows, once, and marks it seen', () => {
        const { result } = renderHook(() => useFeedModeSwitchTip(true));
        expect(result.current.isOpen).toBe(false);

        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS));

        expect(result.current.step).toEqual({ id: 'modeSwitch', target: '[data-feed-mode-switch]' });
        expect(result.current.total).toBe(1);
        expect(result.current.isLast).toBe(true);
        expect(localStorage.getItem(MODE_SWITCH_TIP_SEEN_KEY)).toBe('1');

        act(() => result.current.next());
        expect(result.current.isOpen).toBe(false);
    });

    it('stays closed once seen', () => {
        localStorage.setItem(MODE_SWITCH_TIP_SEEN_KEY, '1');
        const { result } = renderHook(() => useFeedModeSwitchTip(true));
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS * 2));
        expect(result.current.isOpen).toBe(false);
    });

    it('waits while there is no switch, and opens when it shows', () => {
        const { result, rerender } = renderHook(({ shown }) => useFeedModeSwitchTip(shown), { initialProps: { shown: false } });
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS * 2));
        expect(result.current.isOpen).toBe(false);
        expect(localStorage.getItem(MODE_SWITCH_TIP_SEEN_KEY)).toBeNull();

        rerender({ shown: true });
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS));
        expect(result.current.isOpen).toBe(true);
    });

    it('is not marked seen when the switch goes away before it shows', () => {
        const { rerender } = renderHook(({ shown }) => useFeedModeSwitchTip(shown), { initialProps: { shown: true } });
        rerender({ shown: false });
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS * 2));
        expect(localStorage.getItem(MODE_SWITCH_TIP_SEEN_KEY)).toBeNull();
    });

    it('closes when the switch goes away while it is open', () => {
        const { result, rerender } = renderHook(({ shown }) => useFeedModeSwitchTip(shown), { initialProps: { shown: true } });
        act(() => vi.advanceTimersByTime(EDITOR_TOUR_DELAY_MS));
        expect(result.current.isOpen).toBe(true);

        rerender({ shown: false });
        expect(result.current.isOpen).toBe(false);
    });
});
