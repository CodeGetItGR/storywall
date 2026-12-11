import { describe, expect, it, vi } from 'vitest';

import { drawnBusinessSections, scrollToBusinessSection } from './businessSections';

function docWith(ids: string[]) {
    const elements = new Map(
        ids.map((id) => {
            const element = { closest: () => null, scrollIntoView: vi.fn() } as unknown as HTMLElement;
            return [id, element];
        }),
    );
    return { getElementById: (id: string) => elements.get(id) ?? null, elements };
}

describe('drawnBusinessSections', () => {
    it("lists the page's sections in order, leaving out one it doesn't draw", () => {
        const doc = docWith(['business-contact', 'business-events-title', 'business-services-title']);
        expect(drawnBusinessSections(doc)).toEqual(['events', 'services', 'contact']);
    });

    it('lists nothing while the page has no sections (loading, not a professional)', () => {
        expect(drawnBusinessSections(docWith([]))).toEqual([]);
    });
});

describe('scrollToBusinessSection', () => {
    it('scrolls to the section', () => {
        const doc = docWith(['business-services-title']);
        scrollToBusinessSection('services', doc);
        expect(doc.elements.get('business-services-title')?.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });

    it('does nothing when the section is gone', () => {
        expect(() => scrollToBusinessSection('events', docWith([]))).not.toThrow();
    });
});
