import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    businessSectionKeys,
    businessSectionsSnapshot,
    publishBusinessSections,
    scrollToBusinessSection,
    subscribeBusinessSections,
} from './businessSections';

describe('businessSectionKeys', () => {
    it("lists the page's sections in the bar's order once it draws them", () => {
        expect(businessSectionKeys(true)).toEqual(['events', 'services', 'contact']);
    });

    it('lists nothing while the page draws no sections (loading, failed, not a professional)', () => {
        expect(businessSectionKeys(false)).toEqual([]);
    });
});

describe('publishBusinessSections', () => {
    afterEach(() => publishBusinessSections([]));

    it('tells the bar when the sections change, and only then', () => {
        const listener = vi.fn();
        const unsubscribe = subscribeBusinessSections(listener);
        publishBusinessSections(['events', 'contact']);
        publishBusinessSections(['events', 'contact']);
        expect(listener).toHaveBeenCalledTimes(1);
        expect(businessSectionsSnapshot()).toEqual(['events', 'contact']);
        unsubscribe();
    });
});

describe('scrollToBusinessSection', () => {
    it('scrolls to the section', () => {
        const element = { closest: () => null, scrollIntoView: vi.fn() } as unknown as HTMLElement;
        scrollToBusinessSection('services', { getElementById: (id: string) => (id === 'business-services-title' ? element : null) });
        expect(element.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });

    it('does nothing when the section is gone', () => {
        expect(() => scrollToBusinessSection('events', { getElementById: () => null })).not.toThrow();
    });
});
