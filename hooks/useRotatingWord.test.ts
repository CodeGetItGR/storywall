import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useRotatingWord } from '@/hooks/useRotatingWord';

const WORDS = ['one', 'two'];

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe('useRotatingWord', () => {
    it('fades a word out, shows the next one, and starts over after the last', () => {
        const { result } = renderHook(() => useRotatingWord(WORDS, true));
        expect(result.current).toEqual({ word: 'one', isLeaving: false });
        wait(2600);
        expect(result.current).toEqual({ word: 'one', isLeaving: true });
        wait(350);
        expect(result.current).toEqual({ word: 'two', isLeaving: false });
        wait(2600);
        expect(result.current).toEqual({ word: 'one', isLeaving: false });
    });

    it('stays on its word while it is not running', () => {
        const { result } = renderHook(() => useRotatingWord(WORDS, false));
        wait(10_000);
        expect(result.current).toEqual({ word: 'one', isLeaving: false });
    });

    it('never stops half faded', () => {
        const { result, rerender } = renderHook(({ running }) => useRotatingWord(WORDS, running), { initialProps: { running: true } });
        wait(2700);
        rerender({ running: false });
        expect(result.current.isLeaving).toBe(false);
    });
});
