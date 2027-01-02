import { describe, expect, it } from 'vitest';

import { getPinchZoomBox, getUnzoomedSize, getVisualViewportMetrics, isPinchZoomed, keyboardAfter, keyboardClosed } from '@/lib/visualViewport';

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

describe('keyboardAfter', () => {
    const seen = (...sizes: [number, number][]) =>
        sizes
            .slice(1)
            .reduce(
                (before, [width, height]) => keyboardAfter(before, { width, height }),
                keyboardClosed({ width: sizes[0][0], height: sizes[0][1] }),
            ).open;

    it('is open once the page is a keyboard shorter, and closed when it is back', () => {
        expect(seen([412, 780], [412, 480])).toBe(true);
        expect(seen([412, 780], [412, 480], [412, 780])).toBe(false);
    });

    it("isn't the browser's own bars coming and going", () => {
        expect(seen([412, 780], [412, 710])).toBe(false);
        // Noted with the bars showing: the keyboard is measured from the tallest since.
        expect(seen([412, 710], [412, 780], [412, 660])).toBe(true);
    });

    it('stays open when the phone is turned, until the keyboard goes', () => {
        expect(seen([412, 780], [412, 480], [780, 160])).toBe(true);
        expect(seen([412, 780], [412, 480], [780, 160], [780, 190])).toBe(true);
        expect(seen([412, 780], [412, 480], [780, 160], [780, 360])).toBe(false);
        expect(seen([412, 780], [412, 480], [780, 160], [780, 360], [780, 160])).toBe(true);
        expect(seen([412, 780], [412, 480], [780, 160], [412, 480])).toBe(true);
    });

    it('stays closed when the phone is turned without it', () => {
        expect(seen([412, 780], [780, 360])).toBe(false);
        expect(seen([412, 780], [780, 360], [780, 160])).toBe(true);
    });
});
