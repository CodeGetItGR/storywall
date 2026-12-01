import { describe, expect, it } from 'vitest';

import { contrastRatio, INK_COLOR, MIN_INK_CONTRAST } from '@/lib/contrast';
import { contrastOn, pageToneOf, pageToneProps, pageToneStyle, readableTextOn } from '@/lib/pageTone';

const DARK = ['#000000', '#1B2A4A', '#7A1F3D', '#2F2B2D'];
const MIDDLE = ['#FF7A59', '#AC9FC7'];
const LIGHT = ['#FFFFFF', '#F5E6D3', '#EFE7EC'];

describe('readableTextOn', () => {
    it('reads on any colour', () => {
        for (let gray = 0; gray < 256; gray++) {
            const color = `#${gray.toString(16).padStart(2, '0').repeat(3)}`;
            expect(contrastRatio(color, readableTextOn(color))).toBeGreaterThanOrEqual(MIN_INK_CONTRAST);
        }
    });

    it('prefers ink, and is black only where neither ink nor white reads', () => {
        for (const color of [...MIDDLE, ...LIGHT]) expect(readableTextOn(color)).toBe(INK_COLOR);
        for (const color of DARK) expect(readableTextOn(color)).toBe('#FFFFFF');
        expect(readableTextOn('#7D7D7D')).toBe('#000000');
    });
});

describe('contrastOn', () => {
    it("is the text's contrast on the page colour", () => {
        expect(contrastOn('#000000', '#FFFFFF')).toBe(21);
    });
});

describe('pageToneOf', () => {
    it('leaves light pages, and pages it knows nothing about, alone', () => {
        for (const color of LIGHT) expect(pageToneOf(color)).toBeNull();
        expect(pageToneOf(null)).toBeNull();
    });

    it('is light text on a dark page and dark text on a middle colour, labels included', () => {
        for (const [colors, text] of [[DARK, 'light'], [MIDDLE, 'dark']] as const) {
            for (const color of colors) {
                const tone = pageToneOf(color)!;
                expect(tone.text).toBe(text);
                for (const drawn of [tone.ink, tone.muted]) expect(contrastRatio(color, drawn)).toBeGreaterThanOrEqual(MIN_INK_CONTRAST);
            }
        }
    });

    it('is light text on a dark page, and dark text in the side panel above its curtain', () => {
        const tone = pageToneOf('#000000')!;
        expect(tone.text).toBe('light');
        expect(['#000000', INK_COLOR]).toContain(tone.panelInk);
    });
});

describe('what the page is given', () => {
    it('is nothing without a tone', () => {
        expect(pageToneProps(null)).toEqual({});
        expect(pageToneStyle(null)).toBeUndefined();
    });

    it('is the tone and its colours', () => {
        const tone = pageToneOf('#000000');
        expect(pageToneProps(tone)).toEqual({ 'data-page-tone': 'light' });
        expect(pageToneStyle(tone)).toMatchObject({ '--page-ink': '#FFFFFF' });
    });
});
