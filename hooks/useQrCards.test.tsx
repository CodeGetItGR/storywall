import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useQrCards } from '@/hooks/useQrCards';
import { useQrDay } from '@/hooks/useQrDay';

const page = vi.hoisted(() => ({ onScreen: true, still: false }));
vi.mock('@/hooks/useSiteOnScreen', () => ({ useSiteOnScreen: () => page.onScreen }));
vi.mock('@/hooks/useSiteMotionStill', () => ({ useSiteMotionStill: () => page.still }));

const pass = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000));

beforeEach(() => {
    Object.assign(page, { onScreen: true, still: false });
    vi.useFakeTimers();
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('useQrCards', () => {
    it('goes to the next design every six seconds, and round again', () => {
        const { result } = renderHook(() => useQrCards(3));
        expect(result.current.current).toBe(0);
        pass(6);
        expect(result.current).toMatchObject({ current: 1, previous: 0, turn: 1 });
        pass(1);
        expect(result.current.previous).toBeNull();
        pass(11);
        expect(result.current.current).toBe(0);
    });

    it('stays on a picked design for two rounds, then goes on', () => {
        const { result } = renderHook(() => useQrCards(5));
        act(() => result.current.pick(3));
        expect(result.current.current).toBe(3);
        pass(11);
        expect(result.current.current).toBe(3);
        pass(1);
        expect(result.current.current).toBe(4);
    });

    it('steps back from the first to the last', () => {
        const { result } = renderHook(() => useQrCards(5));
        act(() => result.current.step(-1));
        expect(result.current.current).toBe(4);
        act(() => result.current.step(1));
        expect(result.current.current).toBe(0);
    });

    it.each([{ onScreen: false }, { still: true }])('changes only by hand with %o', (state) => {
        Object.assign(page, state);
        const { result } = renderHook(() => useQrCards(5));
        pass(30);
        expect(result.current.current).toBe(0);
        act(() => result.current.pick(2));
        expect(result.current.current).toBe(2);
    });
});

describe('useQrDay', () => {
    it('goes to the next tab when a day is over', () => {
        const { result } = renderHook(() => useQrDay(2));
        pass(8);
        expect(result.current.current).toBe(1);
        pass(8);
        expect(result.current.current).toBe(0);
    });

    it('stays where the visitor put it', () => {
        const { result } = renderHook(() => useQrDay(2));
        act(() => result.current.pick(1));
        pass(60);
        expect(result.current.current).toBe(1);
    });

    it.each([{ onScreen: false }, { still: true }])('waits with %o', (state) => {
        Object.assign(page, state);
        const { result } = renderHook(() => useQrDay(2));
        pass(60);
        expect(result.current.current).toBe(0);
    });
});
