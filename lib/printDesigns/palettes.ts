import type { ColorRole, PaletteKey } from '@/lib/printDesigns/keys';

export type Palette = Record<ColorRole, string>;
export type EventColors = { page: string; card: string; text: string; primary: string };

// Drafts until the owner approves them with the template renders (KAN-310). Nothing gold.
export const FIXED_PALETTES: Record<Exclude<PaletteKey, 'event'>, Palette> = {
    navy: { background: '#f5f7fb', surface: '#ffffff', ink: '#1b2a4a', accent: '#2f5fa7', soft: '#dbe5f4', white: '#ffffff' },
    burgundy: { background: '#fbf5f5', surface: '#ffffff', ink: '#4a1622', accent: '#8c2a3c', soft: '#f1dbe0', white: '#ffffff' },
    forest: { background: '#f4f8f4', surface: '#ffffff', ink: '#1f3b2c', accent: '#2f6b4a', soft: '#dcebe2', white: '#ffffff' },
    mono: { background: '#ffffff', surface: '#ffffff', ink: '#111111', accent: '#111111', soft: '#e6e6e6', white: '#ffffff' },
    rose: { background: '#fdf6f7', surface: '#ffffff', ink: '#4a2a33', accent: '#d0687e', soft: '#f8dde3', white: '#ffffff' },
    sky: { background: '#f3f9fd', surface: '#ffffff', ink: '#17384f', accent: '#3b8fc4', soft: '#d8ecf8', white: '#ffffff' },
};

function parseHex(color: string): [number, number, number] | null {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
    if (!m) return null;
    const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

const toHex = (rgb: readonly number[]) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

export function normalizeHex(color: string, fallback: string): string {
    const rgb = parseHex(color);
    return rgb ? toHex(rgb) : fallback;
}

// weightA of a, the rest of b (CSS color-mix in srgb).
export function mixHex(a: string, b: string, weightA: number): string {
    const ca = parseHex(a) ?? [0, 0, 0];
    const cb = parseHex(b) ?? [255, 255, 255];
    return toHex(ca.map((v, i) => v * weightA + cb[i] * (1 - weightA)));
}

export function eventPalette(colors: EventColors): Palette {
    const fallback = FIXED_PALETTES.navy;
    const accent = normalizeHex(colors.primary, fallback.accent);
    return {
        background: normalizeHex(colors.page, fallback.background),
        surface: normalizeHex(colors.card, fallback.surface),
        ink: normalizeHex(colors.text, fallback.ink),
        accent,
        soft: mixHex(accent, '#ffffff', 0.25),
        white: '#ffffff',
    };
}

export function resolvePalette(key: PaletteKey, event: EventColors): Palette {
    return key === 'event' ? eventPalette(event) : FIXED_PALETTES[key];
}
