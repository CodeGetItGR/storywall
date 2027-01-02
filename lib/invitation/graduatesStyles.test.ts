import { describe, expect, it } from 'vitest';

import {
    cardGraduates,
    coverNameScale,
    graduateCardContext,
    graduatesStyleOf,
    shownFacts,
    showsGraduatePhoto,
    STICKER_ARRANGEMENTS,
    stickerArrangement,
    TITLE_STICKERS,
} from '@/lib/invitation/graduatesStyles';
import type { RenderContext } from '@/lib/invitation/render';

const ctx = (media: (id: string) => string | undefined, camera = false) =>
    ({ media, theme: { elements: [] }, canvasTools: camera ? { photo: () => null } : undefined }) as unknown as RenderContext;

describe('graduatesStyleOf', () => {
    it('draws a block without a style as plain', () => {
        expect(graduatesStyleOf({})).toBe('plain');
        expect(graduatesStyleOf({ style: 'cover' })).toBe('cover');
    });
});

describe('showsGraduatePhoto', () => {
    it('shows the photo shape when there is a photo or the host can add one', () => {
        const photo = { source: 'media' as const, mediaId: 'm-1' };
        expect(showsGraduatePhoto(photo, ctx(() => '/a.png'))).toBe(true);
        expect(showsGraduatePhoto(undefined, ctx(() => undefined))).toBe(false);
        expect(showsGraduatePhoto(undefined, ctx(() => undefined, true))).toBe(true);
    });
});

describe('stickers', () => {
    it('cycles the arrangements by position', () => {
        expect(stickerArrangement(0)).toBe(STICKER_ARRANGEMENTS[0]);
        expect(stickerArrangement(STICKER_ARRANGEMENTS.length)).toBe(STICKER_ARRANGEMENTS[0]);
        expect(stickerArrangement(1)).toBe(STICKER_ARRANGEMENTS[1]);
    });

    it('never puts two stickers in one corner', () => {
        for (const arrangement of [...STICKER_ARRANGEMENTS, TITLE_STICKERS]) {
            const spots = arrangement.map((sticker) => sticker.spot);
            expect(new Set(spots).size).toBe(spots.length);
        }
    });
});

describe('coverNameScale', () => {
    it('keeps short names full size and shrinks long ones, down to a floor', () => {
        expect(coverNameScale('Μαρία')).toBe(1);
        expect(coverNameScale('Αλεξάνδρα-Παναγιώτα')).toBeLessThan(1);
        expect(coverNameScale('Αλεξάνδρα-Παναγιώτα Παπαδημητροπούλου')).toBe(0.6);
    });
});

// Spec 2026-11-29-graduates-top-design.md, "The cards section" (KAN-306).
describe('cardGraduates', () => {
    const maria = { id: 'g1', name: 'Μαρία', degree: '', university: '' };
    const blank = { id: 'g2', name: '', degree: '', university: '' };
    const nikos = { id: 'g3', name: 'Νίκος', degree: '', university: '' };
    const block = (graduates?: (typeof maria)[]) => ({ data: { title: 't', ...(graduates ? { graduates } : {}) } });

    it("reads the feed's cover list, leaving out a graduate with nothing in it", () => {
        const feed = { ...ctx(() => undefined), graduates: [maria, blank] } as RenderContext;
        expect(cardGraduates(block([nikos]), feed)).toEqual([maria]);
    });

    it('falls back to a list saved on the section, and to none', () => {
        expect(cardGraduates(block([blank, nikos]), ctx(() => undefined))).toEqual([nikos]);
        expect(cardGraduates(block(), ctx(() => undefined))).toEqual([]);
    });

    it('leaves out blank graduates in the editor too: the cards are read-only', () => {
        const editor = { ...ctx(() => undefined), graduates: [blank, maria], renderText: () => null } as unknown as RenderContext;
        expect(cardGraduates(block(), editor)).toEqual([maria]);
    });
});

describe('shownFacts', () => {
    it('keeps the typed facts in order and skips blank ones', () => {
        expect(shownFacts({ id: 'g', name: '', degree: '', university: '', facts: ['Κιθάρα', '', '  ', 'Ταξίδια'] })).toEqual(['Κιθάρα', 'Ταξίδια']);
        expect(shownFacts({ id: 'g', name: '', degree: '', university: '' })).toEqual([]);
    });
});

describe('graduateCardContext', () => {
    it('drops the editing tools: the list is edited on the top and in its settings', () => {
        const editor = { ...ctx(() => undefined, true), renderText: () => null } as unknown as RenderContext;
        const card = graduateCardContext(editor);
        expect(card.renderText).toBeUndefined();
        expect(card.canvasTools).toBeUndefined();
        expect(card.media).toBe(editor.media);
    });
});
