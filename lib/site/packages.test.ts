import { describe, expect, it } from 'vitest';

import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import { packagesButtonHref, packagesHref, sitePackages } from '@/lib/site/packages';
import { siteSales } from '@/lib/site/prices';

describe('sitePackages', () => {
    it('tells nothing on sale from a backend that did not answer', () => {
        expect(sitePackages(siteSales(SITE_CONFIG))).toBe('shown');
        expect(sitePackages([])).toBe('none');
        expect(sitePackages(null)).toBe('unknown');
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
