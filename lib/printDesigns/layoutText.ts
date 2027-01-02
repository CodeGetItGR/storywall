import type { FontMetrics } from '@/lib/printDesigns/fonts';

// One function for the preview and the PDF, so both break lines in the same places (spec §6.5).
export const LINE_HEIGHT = 1.2;
const MIN_SHRINK = 0.5;
const SHRINK_STEP = 0.95;

export type TextLine = { text: string; x: number; baseline: number; width: number };
export type TextLayout = { lines: TextLine[]; emMm: number };

// A text's size is its cap height in mm; the em is what fonts are drawn at.
export function emForCapHeight(m: FontMetrics, capMm: number): number {
    return (capMm * m.unitsPerEm) / m.capHeight;
}

function widthOf(text: string, m: FontMetrics, em: number): number {
    return (m.advance(text) * em) / m.unitsPerEm;
}

function breakWord(word: string, m: FontMetrics, em: number, maxWidth: number): string[] {
    const parts: string[] = [];
    let current = '';
    for (const ch of word) {
        if (current && widthOf(current + ch, m, em) > maxWidth) {
            parts.push(current);
            current = ch;
        } else {
            current += ch;
        }
    }
    if (current) parts.push(current);
    return parts;
}

export function wrapLines(text: string, m: FontMetrics, em: number, maxWidth: number): string[] {
    const lines: string[] = [];
    for (const paragraph of text.split('\n')) {
        let current = '';
        for (const word of paragraph.split(/ +/).filter(Boolean)) {
            const candidate = current ? `${current} ${word}` : word;
            if (widthOf(candidate, m, em) <= maxWidth) {
                current = candidate;
                continue;
            }
            if (current) lines.push(current);
            if (widthOf(word, m, em) <= maxWidth) {
                current = word;
            } else {
                const pieces = breakWord(word, m, em, maxWidth);
                lines.push(...pieces.slice(0, -1));
                current = pieces.at(-1) ?? '';
            }
        }
        lines.push(current);
    }
    return lines;
}

function hasWideWord(text: string, m: FontMetrics, em: number, maxWidth: number): boolean {
    return text.split(/[ \n]+/).some((word) => widthOf(word, m, em) > maxWidth);
}

// Text shrinks, down to half size, until it fits the box's height and no word is wider than the box.
export function layoutText(
    text: string,
    m: FontMetrics,
    box: { w: number; h: number },
    sizeMm: number,
    align: 'left' | 'center' | 'right',
): TextLayout {
    let em = emForCapHeight(m, sizeMm);
    const minEm = em * MIN_SHRINK;
    let lines = wrapLines(text, m, em, box.w);
    while ((lines.length * em * LINE_HEIGHT > box.h + 1e-6 || hasWideWord(text, m, em, box.w)) && em > minEm) {
        em = Math.max(minEm, em * SHRINK_STEP);
        lines = wrapLines(text, m, em, box.w);
    }
    const lineHeight = em * LINE_HEIGHT;
    const top = (box.h - lines.length * lineHeight) / 2;
    const glyphHeight = (em * (m.ascent - m.descent)) / m.unitsPerEm;
    const ascent = (em * m.ascent) / m.unitsPerEm;
    const leading = (lineHeight - glyphHeight) / 2;
    return {
        emMm: em,
        lines: lines.map((line, i) => {
            const width = widthOf(line, m, em);
            const x = align === 'left' ? 0 : align === 'center' ? (box.w - width) / 2 : box.w - width;
            return { text: line, width, x, baseline: top + i * lineHeight + leading + ascent };
        }),
    };
}
