import { describe, expect, it } from 'vitest';

import { DECORATIONS, resolvePaint } from '@/lib/printDesigns/decorations';
import { DECORATION_KINDS } from '@/lib/printDesigns/keys';
import { FIXED_PALETTES, mixHex } from '@/lib/printDesigns/palettes';

describe('decorations', () => {
    it('has a drawing for every kind', () => {
        for (const kind of DECORATION_KINDS) {
            expect(DECORATIONS[kind].paths.length).toBeGreaterThan(0);
            expect(DECORATIONS[kind].viewBox.w).toBeGreaterThan(0);
        }
    });

    it('only uses absolute commands pdf-lib and SVG both read', () => {
        for (const kind of DECORATION_KINDS) {
            for (const path of DECORATIONS[kind].paths) expect(path.d).toMatch(/^M[-\d., MLHVCZmlhvcz]+$/);
        }
    });

    it('keeps the cap rule: board in ink, tassel in the chosen colour', () => {
        const palette = FIXED_PALETTES.navy;
        const [skull] = DECORATIONS.cap.paths;
        expect(resolvePaint(skull.fill, palette, palette.accent)).toBe(palette.ink);
        const tassel = DECORATIONS.cap.paths.at(-1)!;
        expect(resolvePaint(tassel.fill, palette, '#123456')).toBe('#123456');
    });

    it('mixes the sticker colours with the chosen colour', () => {
        const palette = FIXED_PALETTES.rose;
        const star = DECORATIONS.star.paths[0];
        expect(resolvePaint(star.fill, palette, '#000000')).toBe(mixHex('#000000', '#f4c95d', 0.35));
    });
});
