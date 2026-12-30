import { beforeEach, describe, expect, it, vi } from 'vitest';

const live = vi.hoisted(() => ({ pages: true }));
vi.mock('@/lib/newLandingRelease', () => ({ showsNewLanding: () => live.pages }));

import { hasPackages, homeProducts, homeProfessions, productPageHref } from '@/lib/site/home/sections';
import type { SitePrice, SitePrices } from '@/lib/site/prices';

const price: SitePrice = { amountMinor: 7500, currency: 'EUR', label: '75€', from: true };
const NOTHING: SitePrices = { products: {}, bundle: null };

beforeEach(() => {
    live.pages = true;
});

describe('homeProducts', () => {
    it('names the four products in order, each with its own price', () => {
        const products = homeProducts({ products: { INVITATION: price }, bundle: null });
        expect(products.map(({ key, price: its }) => [key, its?.label ?? null])).toEqual([
            ['invitation', '75€'],
            ['socialFeed', null],
            ['qr', null],
            ['wishbook', null],
        ]);
    });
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

describe('hasPackages', () => {
    it('is true when one product, or all four together, is on sale', () => {
        expect(hasPackages(NOTHING)).toBe(false);
        expect(hasPackages({ ...NOTHING, products: { QR: price } })).toBe(true);
        expect(hasPackages({ ...NOTHING, bundle: { now: price, before: null, saving: null, feedUpgrade: null } })).toBe(true);
    });

    it('does not count a plan that has no card', () => {
        expect(hasPackages({ ...NOTHING, products: { QR_WISHBOOK: price } })).toBe(false);
    });
});

describe('homeProfessions', () => {
    it('links the seven professions to their pages', () => {
        const links = homeProfessions('el');
        expect(links.map(({ type }) => type)).toEqual(['PLANNER', 'VENUE', 'PHOTOGRAPHER', 'VIDEOGRAPHER', 'DECORATION', 'CATERING', 'MUSIC']);
        for (const { href } of links) expect(href).toMatch(/^\/el\/epaggelmaties\/[a-z-]+$/);
    });
});
