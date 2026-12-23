import { describe, expect, it } from 'vitest';

import type { FontMetrics } from '@/lib/printDesigns/fonts';
import { emForCapHeight, layoutText, LINE_HEIGHT } from '@/lib/printDesigns/layoutText';

// Every character 500 units wide, 1000 units per em, cap height 700.
const MONO: FontMetrics = { unitsPerEm: 1000, ascent: 900, descent: -300, capHeight: 700, advance: (t) => t.length * 500 };

describe('layoutText', () => {
    it('converts cap height to em size', () => {
        expect(emForCapHeight(MONO, 7)).toBeCloseTo(10);
    });

    it('keeps a short line on one line, centred', () => {
        const out = layoutText('Μαρία', MONO, { w: 100, h: 20 }, 7, 'center');
        expect(out.lines).toHaveLength(1);
        expect(out.lines[0].width).toBeCloseTo(25);
        expect(out.lines[0].x).toBeCloseTo(37.5);
    });

    it('wraps Greek and Latin words at spaces', () => {
        const out = layoutText('Καλή αποφοίτηση Maria', MONO, { w: 50, h: 100 }, 7, 'left');
        expect(out.lines.map((l) => l.text)).toEqual(['Καλή', 'αποφοίτηση', 'Maria']);
    });

    it('shrinks a word wider than the box before breaking it', () => {
        const out = layoutText('Πανεπιστήμιο', MONO, { w: 40, h: 100 }, 7, 'left');
        expect(out.lines.map((l) => l.text)).toEqual(['Πανεπιστήμιο']);
        expect(out.lines[0].width).toBeLessThanOrEqual(40);
    });

    it('breaks a word still too wide at half size', () => {
        const out = layoutText('Πανεπιστήμιο', MONO, { w: 20, h: 100 }, 7, 'left');
        expect(out.lines.map((l) => l.text)).toEqual(['Πανεπιστ', 'ήμιο']);
    });

    it('shrinks to fit the box height, never below half size', () => {
        const fits = layoutText('a b c d', MONO, { w: 5, h: 30 }, 7, 'left');
        expect(fits.lines.length * fits.emMm * LINE_HEIGHT).toBeLessThanOrEqual(30 + 1e-6);
        const floor = layoutText('a b c d e f g h i j k l', MONO, { w: 5, h: 1 }, 7, 'left');
        expect(floor.emMm).toBeCloseTo(5);
    });

    it('keeps hard line breaks', () => {
        expect(layoutText('a\nb', MONO, { w: 100, h: 100 }, 7, 'left').lines.map((l) => l.text)).toEqual(['a', 'b']);
    });
});
