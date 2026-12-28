import { describe, expect, it } from 'vitest';

import { designPageColor, hasDesignGame } from '@/lib/designs/savedDesign';

const saved = (pack: unknown) => ({ slug: 'circus', pack, urls: {} });

describe('designPageColor', () => {
    it('is the colour around the design', () => {
        expect(designPageColor(saved({ colors: { page: '#fdf3df' } }))).toBe('#fdf3df');
    });

    it.each([[null], ['text'], [[]], [{}], [{ colors: null }], [{ colors: { page: 3 } }]])('is nothing for %j', (pack) => {
        expect(designPageColor(saved(pack))).toBeUndefined();
    });
});

describe('hasDesignGame', () => {
    it('is true only for a design that draws the game', () => {
        expect(hasDesignGame(saved({ sections: { game: { tag: 'section' } } }))).toBe(true);
        expect(hasDesignGame(saved({ sections: { cover: { tag: 'section' } } }))).toBe(false);
        expect(hasDesignGame(saved(null))).toBe(false);
    });
});
