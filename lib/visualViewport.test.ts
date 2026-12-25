import { describe, expect, it } from 'vitest';

import { getPinchZoomBox, getUnzoomedSize, getVisualViewportMetrics, isPinchZoomed } from '@/lib/visualViewport';

describe('getVisualViewportMetrics', () => {
    it('keeps the bottom inset at zero when no typing control is focused', () => {
        expect(getVisualViewportMetrics(800, { height: 480, offsetTop: 0, scale: 1 }, false)).toEqual({
            height: 480,
            pageHeight: 480,
            offsetTop: 0,
            bottomInset: 0,
            centerY: 240,
        });
    });

    it('exposes keyboard overlap while a typing control is focused', () => {
        expect(getVisualViewportMetrics(800, { height: 480, offsetTop: 20, scale: 1 }, true)).toEqual({
            height: 480,
            pageHeight: 480,
            offsetTop: 20,
            bottomInset: 300,
            centerY: 260,
        });
    });

    it('ignores small browser chrome changes', () => {
        expect(getVisualViewportMetrics(800, { height: 750, offsetTop: 0, scale: 1 }, true).bottomInset).toBe(0);
    });

    it('keeps the page height at the unzoomed visible height during a pinch zoom', () => {
        expect(getVisualViewportMetrics(800, { height: 400, offsetTop: 200, scale: 2 }, false).pageHeight).toBe(800);
    });
});

describe('getUnzoomedSize', () => {
    // iOS Safari reports the zoomed-in size in innerWidth and innerHeight.
    it('is the size on the screen, pinch zoomed or not', () => {
        const visualViewport = { width: 195.2, height: 400.3, scale: 2 };
        expect(getUnzoomedSize({ innerWidth: 195, innerHeight: 400, visualViewport })).toEqual({ width: 390, height: 801 });
    });

    it("is the window's size without a visual viewport", () => {
        expect(getUnzoomedSize({ innerWidth: 390, innerHeight: 800, visualViewport: null })).toEqual({ width: 390, height: 800 });
    });
});

describe('getPinchZoomBox', () => {
    it('is null when the page is not zoomed', () => {
        expect(getPinchZoomBox({ scale: 1, width: 390, height: 800, offsetLeft: 0, offsetTop: 0 })).toBeNull();
    });

    it('covers the visible area at its unzoomed size', () => {
        expect(getPinchZoomBox({ scale: 2, width: 195, height: 400, offsetLeft: 50, offsetTop: 120 })).toEqual({
            width: 390,
            height: 800,
            transform: 'translate(50px, 120px) scale(0.5)',
        });
    });
});

describe('isPinchZoomed', () => {
    it('ignores float noise around 1', () => {
        expect(isPinchZoomed({ scale: 1.000001 })).toBe(false);
    });

    it('is true once the page is zoomed in', () => {
        expect(isPinchZoomed({ scale: 1.5 })).toBe(true);
    });
});
