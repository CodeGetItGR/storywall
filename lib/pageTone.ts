import type { CSSProperties } from 'react';

import { contrastRatio, INK_COLOR, MIN_INK_CONTRAST, mixColors, tooDarkForInk } from '@/lib/contrast';

// The colours of everything drawn straight on a page ink doesn't read on (KAN-278). Cards and pills keep theirs.
export type PageTone = {
    // Light text on a dark page, or dark text on a middle colour.
    text: 'light' | 'dark';
    ink: string;
    muted: string;
    // Text on the side panel's white curtain over a theme.
    panelInk: string;
};

const WHITE = '#FFFFFF';
const BLACK = '#000000';
// How far the labels are from the text's colour, toward the page's.
const MUTED_MIX = 0.2;
// The side panel's curtain (RightContextPanel: bg-white/50).
const CURTAIN = 0.5;

// The text's contrast on the page's colour.
export function contrastOn(surface: string, color: string): number {
    return contrastRatio(color, surface);
}

function reads(surface: string, color: string): boolean {
    return contrastOn(surface, color) >= MIN_INK_CONTRAST;
}

// Ink, else white, else black: one of them reads on any colour.
export function readableTextOn(surface: string): string {
    return [INK_COLOR, WHITE].find((color) => reads(surface, color)) ?? BLACK;
}

// null: the page keeps the app's own text colours.
export function pageToneOf(surface: string | null | undefined): PageTone | null {
    if (!surface || !tooDarkForInk(surface)) return null;
    const ink = readableTextOn(surface);
    const soft = mixColors(ink, surface, MUTED_MIX);
    const curtain = mixColors(surface, WHITE, CURTAIN);
    return {
        text: ink === WHITE ? 'light' : 'dark',
        ink,
        muted: reads(surface, soft) ? soft : ink,
        panelInk: reads(curtain, INK_COLOR) ? INK_COLOR : BLACK,
    };
}

// On the page's scope: `.on-page` elements inside it (app/globals.css) take these colours.
export function pageToneProps(tone: PageTone | null | undefined): { 'data-page-tone'?: PageTone['text'] } {
    return tone ? { 'data-page-tone': tone.text } : {};
}

export function pageToneStyle(tone: PageTone | null | undefined): CSSProperties | undefined {
    if (!tone) return undefined;
    return { '--page-ink': tone.ink, '--page-ink-muted': tone.muted, '--page-panel-ink': tone.panelInk } as CSSProperties;
}
