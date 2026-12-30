import { describe, expect, it } from 'vitest';

import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import { hasPackages, packagesButtonHref, packagesHref, sitePackages } from '@/lib/site/packages';
import type { SitePrice, SitePrices } from '@/lib/site/prices';

const price: SitePrice = { amountMinor: 7500, currency: 'EUR', label: '75€', from: true };
const NOTHING: SitePrices = { products: {}, bundle: null };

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

describe('sitePackages', () => {
    it('tells nothing on sale from a backend that did not answer', () => {
        expect(sitePackages(SITE_CONFIG, 'el')).toBe('shown');
        expect(sitePackages({ ...SITE_CONFIG, planTiers: [] }, 'el')).toBe('none');
        expect(sitePackages(null, 'el')).toBe('unknown');
    });
});

describe('packagesHref', () => {
    it('stays on the page only for a section the server has sent', () => {
        expect(packagesHref('socialFeed', 'el', 'shown')).toBe('#paketa');
        expect(packagesHref('qr', 'en', 'shown')).toBe('#paketa');
        for (const packages of ['none', 'unknown'] as const) {
            expect(packagesHref('socialFeed', 'el', packages)).toBe('/el#paketa');
            expect(packagesHref('qr', 'en', packages)).toBe('/#paketa');
        }
    });

    it('opens the home page from the invitation page, which has a price box instead', () => {
        expect(packagesHref('invitation', 'el', 'shown')).toBe('/el#paketa');
    });

    it('always stays on the home page', () => {
        for (const packages of ['shown', 'none', 'unknown'] as const) expect(packagesHref('home', 'el', packages)).toBe('#paketa');
    });
});

describe('packagesButtonHref', () => {
    it('is nothing while nothing is on sale, and goes where the header goes otherwise', () => {
        expect(packagesButtonHref('qr', 'el', 'none')).toBeNull();
        expect(packagesButtonHref('qr', 'el', 'unknown')).toBe('/el#paketa');
        expect(packagesButtonHref('qr', 'el', 'shown')).toBe('#paketa');
    });
});
