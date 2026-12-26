import { describe, expect, it } from 'vitest';

import { SAMPLE_CONTEXT, SAMPLE_GRADUATES } from '@/lib/printDesigns/__fixtures__/sampleDesign';
import { graduateFor, isItemUnused, photoKey, resolvePhoto, resolveText, setBoundText, tickedGraduates } from '@/lib/printDesigns/bindings';
import type { PrintDesignDocument } from '@/lib/printDesigns/document';

const doc = { graduates: SAMPLE_GRADUATES } as PrintDesignDocument;

describe('bindings', () => {
    it('numbers slots among the ticked graduates only', () => {
        expect(tickedGraduates(doc).map((g) => g.id)).toEqual(['g-maria', 'g-nikos', 'g-giorgos', 'g-sofia', 'g-anna']);
        expect(graduateFor(doc, { bind: 'graduate', slot: 2, field: 'name' })?.id).toBe('g-giorgos');
    });

    it('follows a pinned graduate id over the slot', () => {
        expect(graduateFor(doc, { bind: 'graduate', slot: 0, graduateId: 'g-sofia', field: 'name' })?.id).toBe('g-sofia');
        // A pinned but unticked graduate is unused.
        expect(graduateFor(doc, { bind: 'graduate', slot: 0, graduateId: 'g-eleni', field: 'name' })).toBeUndefined();
    });

    it("gives each sticker copy the next ticked graduate with 'each'", () => {
        expect(graduateFor(doc, { bind: 'graduate', slot: 'each', field: 'name' }, 1)?.id).toBe('g-nikos');
        expect(graduateFor(doc, { bind: 'graduate', slot: 'each', field: 'name' }, 6)?.id).toBe('g-nikos');
    });

    it('resolves texts: plain, title, graduate fields and the year', () => {
        expect(resolveText(doc, 'Γεια', SAMPLE_CONTEXT)).toBe('Γεια');
        expect(resolveText(doc, { bind: 'title' }, SAMPLE_CONTEXT)).toBe('Αποφοίτηση 2026');
        expect(resolveText(doc, { bind: 'graduate', slot: 1, field: 'degree' }, SAMPLE_CONTEXT)).toBe('Πληροφορική');
        expect(resolveText(doc, { bind: 'graduate', slot: 0, field: 'year' }, SAMPLE_CONTEXT)).toBe('2026');
        expect(resolveText(doc, { bind: 'graduate', slot: 9, field: 'name' }, SAMPLE_CONTEXT)).toBeNull();
    });

    it('resolves photos and flags unused items', () => {
        expect(resolvePhoto(doc, { bind: 'graduate', slot: 0, field: 'photo' })).toEqual({ kind: 'media', mediaId: 'm1' });
        expect(resolvePhoto(doc, null)).toBeNull();
        const item = { type: 'text', content: { bind: 'graduate', slot: 7, field: 'name' } } as never;
        expect(isItemUnused(doc, item)).toBe(true);
    });

    it('edits the bound graduate copy so every item bound to it changes', () => {
        const copy = structuredClone(doc);
        setBoundText(copy, { bind: 'graduate', slot: 1, field: 'name' }, 'Νίκος Γ.');
        expect(copy.graduates[1].name).toBe('Νίκος Γ.');
    });

    it('keys photos by source', () => {
        expect(photoKey({ kind: 'print', printPhotoId: 'a' })).toBe('print:a');
        expect(photoKey({ kind: 'media', mediaId: 'b' })).toBe('media:b');
        expect(photoKey({ kind: 'invitation', ref: { source: 'media', mediaId: 'c' } })).toBe('invitation:media:c');
        expect(photoKey({ kind: 'invitation', ref: { source: 'theme', assetId: 'a' } })).toBe('invitation:theme:a');
    });
});
