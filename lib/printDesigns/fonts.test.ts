// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { fontFile, hasGreekGlyphs, metricsFromBytes, PRINT_FONTS, svgFontFamily } from '@/lib/printDesigns/fonts';
import { FONT_KEYS } from '@/lib/printDesigns/keys';

const bytesOf = (url: string) => new Uint8Array(readFileSync(join(process.cwd(), 'public', url)));

describe('print fonts', () => {
    it.each(FONT_KEYS)('%s has its files and Greek', async (key) => {
        const bytes = bytesOf(fontFile(key, 'regular'));
        expect(await hasGreekGlyphs(bytes)).toBe(true);
        const metrics = await metricsFromBytes(bytes);
        expect(metrics.capHeight).toBeGreaterThan(0);
        expect(metrics.advance('Μαρία')).toBeGreaterThan(0);
    });

    it('falls back to the regular file when a family has no bold', () => {
        expect(PRINT_FONTS['gfs-didot'].bold).toBeUndefined();
        expect(fontFile('gfs-didot', 'bold')).toBe(fontFile('gfs-didot', 'regular'));
    });

    it('names a CSS family per face for the SVG preview', () => {
        expect(svgFontFamily('noto-sans', 'bold')).toBe('print-noto-sans-bold');
    });
});
