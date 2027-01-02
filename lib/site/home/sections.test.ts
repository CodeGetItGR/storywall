import { beforeEach, describe, expect, it, vi } from 'vitest';

const live = vi.hoisted(() => ({ pages: true }));
vi.mock('@/lib/newLandingRelease', () => ({ showsNewLanding: () => live.pages }));

import { homeProfessions, productPageHref } from '@/lib/site/home/sections';

beforeEach(() => {
    live.pages = true;
});

describe('productPageHref', () => {
    it('opens the page of the language', () => {
        expect(productPageHref('invitation', 'el')).toBe('/el/ilektroniko-prosklitirio');
        expect(productPageHref('qr', 'en')).toBe('/qr-photo-sharing');
    });

    it('is nothing for the guest book, which has no page, and for a page that is not live', () => {
        expect(productPageHref('wishbook', 'el')).toBeNull();
        live.pages = false;
        expect(productPageHref('socialFeed', 'el')).toBeNull();
    });
});

describe('homeProfessions', () => {
    it('links the seven professions to their pages', () => {
        const links = homeProfessions('el');
        expect(links.map(({ type }) => type)).toEqual(['PLANNER', 'VENUE', 'PHOTOGRAPHER', 'VIDEOGRAPHER', 'DECORATION', 'CATERING', 'MUSIC']);
        for (const { href } of links) expect(href).toMatch(/^\/el\/epaggelmaties\/[a-z-]+$/);
    });
});
