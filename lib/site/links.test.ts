import { afterEach, describe, expect, it, vi } from 'vitest';

import { locales } from '@/i18n/config';
import { PRODUCT_PAGES } from '@/i18n/publicLocale';
import {
    SITE_SECTION,
    siteCompanyLinks,
    siteHeaderLinks,
    type SiteLink,
    siteOccasionLinks,
    type SitePageKey,
    siteProductLinks,
} from '@/lib/site/links';

const PAGES: SitePageKey[] = ['home', ...PRODUCT_PAGES];

const hrefs = (links: SiteLink[]) => Object.fromEntries(links.map(({ key, href }) => [key, href]));

afterEach(() => {
    vi.unstubAllEnvs();
});

describe('siteHeaderLinks', () => {
    it('scrolls to the sections on the home page', () => {
        expect(siteHeaderLinks('home', 'el')).toEqual([
            { key: 'products', href: '#products' },
            { key: 'occasions', href: '#occasions' },
            { key: 'packages', href: '#paketa' },
            { key: 'partners', href: '#partners' },
        ]);
    });

    it('opens the home sections from another page, in its language', () => {
        expect(hrefs(siteHeaderLinks('socialFeed', 'el'))).toMatchObject({
            products: '/el#products',
            occasions: '/el#occasions',
            partners: '/el#partners',
        });
        expect(hrefs(siteHeaderLinks('invitation', 'en')).products).toBe('/#products');
    });

    it('stays on the page for packages only where it has its own', () => {
        expect(hrefs(siteHeaderLinks('socialFeed', 'el')).packages).toBe('#paketa');
        expect(hrefs(siteHeaderLinks('qr', 'en')).packages).toBe('#paketa');
        expect(hrefs(siteHeaderLinks('invitation', 'el')).packages).toBe('/el#paketa');
    });
});

describe('siteProductLinks', () => {
    it('links the product pages and leaves the guest book as text', () => {
        expect(siteProductLinks('el')).toEqual([
            { key: 'invitation', href: '/el/ilektroniko-prosklitirio' },
            { key: 'socialFeed', href: '/el/social-feed' },
            { key: 'qr', href: '/el/qr-photo-upload' },
            { key: 'wishbook', href: null },
        ]);
    });

    it('links none of them on the production site before launch', () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        expect(siteProductLinks('en').every(({ href }) => href === null)).toBe(true);
    });
});

describe('siteOccasionLinks', () => {
    it('leaves the pages that are not live as text', () => {
        expect(siteOccasionLinks('el', ['WEDDING'])).toEqual([
            { key: 'WEDDING', href: '/el/gamos' },
            { key: 'BAPTISM', href: null },
            { key: 'GENDER_REVEAL', href: null },
            { key: 'PRIVATE_PARTY', href: null },
        ]);
    });

    it('links each one when its page opens', () => {
        expect(hrefs(siteOccasionLinks('en', ['WEDDING', 'BAPTISM', 'GENDER_REVEAL', 'PRIVATE_PARTY']))).toEqual({
            WEDDING: '/weddings',
            BAPTISM: '/baptisms',
            GENDER_REVEAL: '/gender-reveal',
            PRIVATE_PARTY: '/private-parties',
        });
    });
});

describe('siteCompanyLinks', () => {
    it('leaves out "become a partner" while its page is hidden', () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        expect(siteCompanyLinks('invitation', 'el')).toEqual([
            { key: 'packages', href: '/el#paketa' },
            { key: 'faq', href: '#faq' },
        ]);
    });

    it('links it where the page shows', () => {
        expect(hrefs(siteCompanyLinks('home', 'el')).becomePartner).toBe('/el/epaggelmaties');
    });
});

describe('every link', () => {
    const all = locales.flatMap((locale) => [
        ...PAGES.flatMap((page) => [...siteHeaderLinks(page, locale), ...siteCompanyLinks(page, locale)]),
        ...siteProductLinks(locale),
        ...siteOccasionLinks(locale, ['WEDDING', 'BAPTISM', 'GENDER_REVEAL', 'PRIVATE_PARTY']),
    ]);
    const live = all.flatMap(({ href }) => (href === null ? [] : [href]));

    it('goes somewhere', () => {
        expect(live.filter((href) => href === '' || href.endsWith('#'))).toEqual([]);
    });

    it('points only at known sections', () => {
        const ids = live.filter((href) => href.includes('#')).map((href) => href.split('#')[1]);
        expect(ids.length).toBeGreaterThan(0);
        expect(ids.filter((id) => !(Object.values(SITE_SECTION) as string[]).includes(id))).toEqual([]);
    });
});
