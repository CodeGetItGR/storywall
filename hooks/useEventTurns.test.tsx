import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useEventTurns } from '@/hooks/useEventTurns';

const state = vi.hoisted(() => ({ onScreen: true, still: false }));
vi.mock('@/hooks/useSiteOnScreen', () => ({ useSiteOnScreen: () => state.onScreen }));
vi.mock('@/hooks/useSiteMotionStill', () => ({ useSiteMotionStill: () => state.still }));

const TURN = 9000;
const mount = () => renderHook(() => useEventTurns({ count: 4, seconds: 9 }));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(state, { onScreen: true, still: false });
});
afterEach(() => vi.useRealTimers());

describe('useEventTurns', () => {
    it('shows every event in turn and starts over', () => {
        const { result } = mount();
        expect(result.current).toMatchObject({ shown: 0, leaving: null, isPicked: false });
        wait(TURN);
        expect(result.current).toMatchObject({ shown: 1, leaving: 0 });
        wait(TURN * 3);
        expect(result.current).toMatchObject({ shown: 0, leaving: 3 });
    });

    it('stays on what the visitor picked', () => {
        const { result } = mount();
        act(() => result.current.pick(2));
        wait(TURN * 2);
        expect(result.current).toMatchObject({ shown: 2, leaving: null, isPicked: true });
    });

    it('moves one event with a swipe, around both ends', () => {
        const { result } = mount();
        act(() => result.current.step(-1));
        expect(result.current).toMatchObject({ shown: 3, isPicked: true });
        act(() => result.current.step(1));
        expect(result.current.shown).toBe(0);
        act(() => result.current.step(0));
        expect(result.current.shown).toBe(0);
    });

    it('a tap is not a pick', () => {
        const { result } = mount();
        act(() => result.current.step(0));
        expect(result.current.isPicked).toBe(false);
    });

    it('waits off screen and with reduced motion', () => {
        state.onScreen = false;
        const offScreen = mount();
        wait(TURN * 2);
        expect(offScreen.result.current.shown).toBe(0);
        Object.assign(state, { onScreen: true, still: true });
        const still = mount();
        wait(TURN * 2);
        expect(still.result.current.shown).toBe(0);
    });
});
