import { describe, expect, it } from 'vitest';

import { photosValues } from '@/lib/designs/values/photos';

const WORDS = { heading: { el: 'Το άλμπουμ μου', en: 'My album' } };
const photos = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ id: `photo-${index}`, url: `/${index}.webp`, alt: `Φωτογραφία ${index + 1}` }));

describe('photosValues', () => {
    it('gives each photo with its own words, in their order', () => {
        expect(photosValues(photos(2), WORDS, 'el').items).toEqual([
            { id: 'photo-0', texts: {}, photo: { url: '/0.webp', alt: 'Φωτογραφία 1' } },
            { id: 'photo-1', texts: {}, photo: { url: '/1.webp', alt: 'Φωτογραφία 2' } },
        ]);
        expect(photosValues([], WORDS, 'el').items).toEqual([]);
    });

    it('shows the first ten of eleven', () => {
        const ids = photosValues(photos(11), WORDS, 'el').items.map(({ id }) => id);
        expect(ids).toEqual(photos(10).map(({ id }) => id));
    });

    it('has the design’s own words in the guest’s language', () => {
        expect(photosValues([], WORDS, 'el').texts).toEqual({ heading: { shown: 'Το άλμπουμ μου' } });
        expect(photosValues([], WORDS, 'en').texts.heading.shown).toBe('My album');
    });
});
