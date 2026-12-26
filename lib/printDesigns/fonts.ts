import type { FontKey } from '@/lib/printDesigns/keys';

export type FontWeight = 'regular' | 'bold';
export type FontFaceFiles = { family: string; regular: string; bold?: string };

export const PRINT_FONTS: Record<FontKey, FontFaceFiles> = {
    'noto-sans': { family: 'Noto Sans', regular: '/fonts/printDesigns/NotoSans-Regular.ttf', bold: '/fonts/printDesigns/NotoSans-Bold.ttf' },
    'noto-serif': { family: 'Noto Serif', regular: '/fonts/printDesigns/NotoSerif-Regular.ttf', bold: '/fonts/printDesigns/NotoSerif-Bold.ttf' },
    'gfs-didot': { family: 'GFS Didot', regular: '/fonts/printDesigns/GFSDidot-Regular.ttf' },
    comfortaa: { family: 'Comfortaa', regular: '/fonts/printDesigns/Comfortaa-Regular.ttf', bold: '/fonts/printDesigns/Comfortaa-Bold.ttf' },
};

export const DEFAULT_PRINT_FONT: FontKey = 'noto-sans';

// Font units. `descent` is negative, as fontkit reports it.
export type FontMetrics = { unitsPerEm: number; ascent: number; descent: number; capHeight: number; advance: (text: string) => number };

export function fontFile(key: FontKey, weight: FontWeight): string {
    const face = PRINT_FONTS[key];
    return (weight === 'bold' && face.bold) || face.regular;
}

// The CSS family the SVG preview uses; usePrintFonts registers it with the FontFace API.
export function svgFontFamily(key: FontKey, weight: FontWeight): string {
    return `print-${key}-${weight}`;
}

async function openFont(bytes: Uint8Array) {
    const fontkit = (await import('@pdf-lib/fontkit')).default;
    return fontkit.create(bytes);
}

export async function metricsFromBytes(bytes: Uint8Array): Promise<FontMetrics> {
    const font = await openFont(bytes);
    return {
        unitsPerEm: font.unitsPerEm,
        ascent: font.ascent,
        descent: font.descent,
        capHeight: font.capHeight || font.ascent * 0.7,
        advance: (text) => font.layout(text).advanceWidth,
    };
}

// The kerning after each glyph of a text, in thousandths of an em, for the PDF's text operator.
export async function glyphGaps(bytes: Uint8Array): Promise<(text: string) => number[]> {
    const font = await openFont(bytes);
    return (text) => {
        const { glyphs, positions } = font.layout(text);
        return glyphs.map((glyph, i) => Math.round(((positions[i].xAdvance - glyph.advanceWidth) * 1000) / font.unitsPerEm));
    };
}

// A font joins the list only when it draws Greek (spec §6.5).
const GREEK_SAMPLE = 'ΑΩαωάέήίόύώϊΐ';

export async function hasGreekGlyphs(bytes: Uint8Array): Promise<boolean> {
    try {
        const font = await openFont(bytes);
        return [...GREEK_SAMPLE].every((ch) => font.hasGlyphForCodePoint(ch.codePointAt(0)!));
    } catch {
        return false;
    }
}
