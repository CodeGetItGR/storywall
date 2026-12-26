import { describe, expect, it } from 'vitest';

import { SAMPLE_GRADUATES } from '@/lib/printDesigns/__fixtures__/sampleDesign';
import { itemBinding } from '@/lib/printDesigns/bindings';
import type { PrintDesignDocument } from '@/lib/printDesigns/document';
import { boundsOf, boxCorners, rectsOverlap } from '@/lib/printDesigns/geometry';
import { printSize } from '@/lib/printDesigns/printSpecs';
import { markEdited, resetToTemplate, setTicked } from '@/lib/printDesigns/reflow';
import { buildTemplate } from '@/lib/printDesigns/templates';

function base(size: 'banner-200x100' | 'banner-150x50' = 'banner-200x100', count = SAMPLE_GRADUATES.length): PrintDesignDocument {
    const graduates = SAMPLE_GRADUATES.map((g, i) => ({ ...g, ticked: i < count }));
    return {
        version: 1,
        product: 'banner',
        size,
        look: 'plain',
        palette: 'navy',
        edited: false,
        graduates,
        items: buildTemplate({ look: 'plain', spec: printSize(size), ticked: count }),
    };
}

const slotsOf = (doc: PrintDesignDocument) =>
    new Set(
        doc.items
            .map(itemBinding)
            .filter(Boolean)
            .map((b) => b!.slot),
    );

describe('reflow', () => {
    it('re-runs the template while the design is not edited', () => {
        const doc = setTicked(base(), 'g-maria', false);
        expect(slotsOf(doc).size).toBe(5);
        expect(doc.edited).toBe(false);
    });

    it('pins bindings to graduates on the first hand edit', () => {
        const doc = markEdited(base());
        expect(doc.edited).toBe(true);
        const photo = doc.items.find((i) => i.id === 'g1-photo')!;
        expect(itemBinding(photo)?.graduateId).toBe('g-nikos');
    });

    it('after editing, unticking hides only that graduate and moves nobody', () => {
        const edited = markEdited(base());
        const doc = setTicked(edited, 'g-maria', false);
        expect(doc.items).toEqual(edited.items);
        expect(doc.graduates.find((g) => g.id === 'g-maria')!.ticked).toBe(false);
    });

    it('after editing, ticking adds a group for that graduate where it overlaps nothing', () => {
        const edited = markEdited(base('banner-150x50', 2));
        const doc = setTicked(edited, 'g-anna', true);
        const added = doc.items.filter((i) => itemBinding(i)?.graduateId === 'g-anna');
        expect(added.map((i) => i.type).sort()).toEqual(['photo', 'text', 'text']);
        const addedBounds = boundsOf(added.flatMap(boxCorners));
        for (const other of edited.items.filter((i) => i.id !== 'bg')) expect(rectsOverlap(addedBounds, boundsOf(boxCorners(other)))).toBe(false);
    });

    it('puts an added group in the centre when the page is full', () => {
        const doc = setTicked(markEdited(base('banner-200x100', 5)), 'g-anna', true);
        const b = boundsOf(doc.items.filter((i) => itemBinding(i)?.graduateId === 'g-anna').flatMap(boxCorners));
        expect(b.x + b.w / 2).toBeCloseTo(1000);
        expect(b.y + b.h / 2).toBeCloseTo(500);
    });

    it('resets to the template and clears edited', () => {
        const doc = resetToTemplate(markEdited(base()));
        expect(doc.edited).toBe(false);
        expect(doc.items.every((i) => !itemBinding(i)?.graduateId)).toBe(true);
    });
});
