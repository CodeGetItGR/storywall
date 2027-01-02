import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useWindowSize } from '@/hooks/useWindowSize';

// A visual viewport jsdom doesn't have: change it, then say so.
function stubViewport(width: number, height: number) {
    const viewport = Object.assign(new EventTarget(), { width, height, scale: 1 });
    vi.stubGlobal('visualViewport', viewport);
    return (next: Partial<{ width: number; height: number; scale: number }>) =>
        act(() => {
            Object.assign(viewport, next);
            viewport.dispatchEvent(new Event('resize'));
        });
}

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('useWindowSize', () => {
    it('stays through a pinch zoom', () => {
        const change = stubViewport(390, 800);
        const { result } = renderHook(() => useWindowSize());
        expect(result.current).toEqual({ width: 390, height: 800 });
        // As iOS Safari does.
        vi.stubGlobal('innerWidth', 195);
        vi.stubGlobal('innerHeight', 400);
        change({ width: 195, height: 400, scale: 2 });
        expect(result.current).toEqual({ width: 390, height: 800 });
    });

    // The on-screen keyboard changes the visual viewport alone.
    it('follows a change the window says nothing of', () => {
        const change = stubViewport(390, 800);
        const { result } = renderHook(() => useWindowSize());
        change({ height: 500 });
        expect(result.current).toEqual({ width: 390, height: 500 });
    });

    it("is the window's size without a visual viewport", () => {
        vi.stubGlobal('visualViewport', null);
        const { result } = renderHook(() => useWindowSize());
        expect(result.current).toEqual({ width: window.innerWidth, height: window.innerHeight });
        vi.stubGlobal('innerWidth', 600);
        act(() => void window.dispatchEvent(new Event('resize')));
        expect(result.current.width).toBe(600);
    });
});
