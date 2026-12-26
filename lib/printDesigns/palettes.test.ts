import { describe, expect, it } from 'vitest';

import { COLOR_ROLES, PALETTE_KEYS } from '@/lib/printDesigns/keys';
import { eventPalette, FIXED_PALETTES, mixHex, resolvePalette } from '@/lib/printDesigns/palettes';

const EVENT = { page: '#FAF7F2', card: '#ffffff', text: '#222', primary: '#3366cc' };

describe('palettes', () => {
    it('mixes two colours', () => {
        expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
        expect(mixHex('#3366cc', '#ffffff', 1)).toBe('#3366cc');
    });

    it('builds the event palette from the feed colours', () => {
        expect(eventPalette(EVENT)).toEqual({
            background: '#faf7f2',
            surface: '#ffffff',
            ink: '#222222',
            accent: '#3366cc',
            soft: mixHex('#3366cc', '#ffffff', 0.25),
            white: '#ffffff',
        });
    });

    it('falls back to the navy palette for a colour it cannot read', () => {
        expect(eventPalette({ ...EVENT, primary: 'var(--x)' }).accent).toBe(FIXED_PALETTES.navy.accent);
    });

    it('has every role in every palette and nothing gold', () => {
        for (const key of PALETTE_KEYS) {
            const palette = resolvePalette(key, EVENT);
            expect(Object.keys(palette).sort()).toEqual([...COLOR_ROLES].sort());
        }
        expect(JSON.stringify(FIXED_PALETTES)).not.toMatch(/#(d4af37|ffd700|c9a227)/i);
    });
});
