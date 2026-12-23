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

    // Spec §6.4: nothing gold anywhere. The feed's stickers mix gold in; the printed ones must not.
    it('keeps gold out of every sticker colour', () => {
        expect(JSON.stringify(DECORATIONS)).not.toContain('#f4c95d');
        for (const palette of Object.values(FIXED_PALETTES)) {
            const star = resolvePaint(DECORATIONS.star.paths[0].fill, palette, palette.accent)!;
            const [r, g, b] = [1, 3, 5].map((i) => parseInt(star.slice(i, i + 2), 16));
            expect(r > b + 40 && g > b + 40).toBe(false);
        }
    });

    it('mixes the sticker colours with the chosen colour', () => {
        const palette = FIXED_PALETTES.rose;
        const star = DECORATIONS.star.paths[0];
        expect(resolvePaint(star.fill, palette, '#000000')).toBe(mixHex('#000000', '#ffffff', 0.6));
    });
});
