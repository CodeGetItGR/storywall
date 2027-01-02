import { describe, expect, it } from 'vitest';

import { quotesPrice, siteFaqItems } from '@/lib/site/faq';

const ITEMS = [
    { q: 'How much?', a: '{price}. You design it for free.' },
    { q: 'An app?', a: 'No.' },
];

describe('siteFaqItems', () => {
    it('fills in the price', () => {
        expect(siteFaqItems(ITEMS, 'From €69')).toEqual([
            { q: 'How much?', a: 'From €69. You design it for free.' },
            { q: 'An app?', a: 'No.' },
        ]);
    });

    it('drops the price sentence alone when there is no price', () => {
        expect(siteFaqItems(ITEMS, null)[0].a).toBe('You design it for free.');
    });

    it('knows which answers quote it', () => {
        expect(ITEMS.map(({ a }) => quotesPrice(a))).toEqual([true, false]);
    });
});
