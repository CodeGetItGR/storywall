import { describe, expect, it } from 'vitest';

import { printDesignDocumentSchema } from '@/lib/printDesigns/document';
import { newPrintDocument } from '@/lib/printDesigns/newDocument';

const eventGraduates = Array.from({ length: 12 }, (_, i) => ({
    id: `g${i}`,
    name: `N${i}`,
    degree: 'D',
    university: 'U',
    photo: i === 0 ? ({ source: 'media', mediaId: 'm0' } as const) : undefined,
}));

describe('newPrintDocument', () => {
    it('copies up to 10 graduates, all ticked, and builds the template', () => {
        const doc = newPrintDocument({ size: 'poster-a3', look: 'cap', palette: 'event', graduates: eventGraduates });
        printDesignDocumentSchema.parse(doc);
        expect(doc.graduates).toHaveLength(10);
        expect(doc.graduates.every((g) => g.ticked)).toBe(true);
        expect(doc.graduates[0].photo).toEqual({ kind: 'invitation', ref: { source: 'media', mediaId: 'm0' } });
        expect(doc.edited).toBe(false);
        expect(doc.product).toBe('poster');
    });

    it('cuts texts longer than a design allows', () => {
        const doc = newPrintDocument({
            size: 'poster-a3',
            look: 'plain',
            palette: 'navy',
            graduates: [{ id: 'g', name: 'Μ'.repeat(300), degree: 'Ν'.repeat(300), university: 'Π'.repeat(300) }],
        });
        expect(printDesignDocumentSchema.safeParse(doc).success).toBe(true);
    });

    it('defaults stickers to the photo variant', () => {
        expect(newPrintDocument({ size: 'sticker-round-40', look: 'plain', palette: 'navy', graduates: [] }).variant).toBe('photo');
    });
});
