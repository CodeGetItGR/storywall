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
import { packagesHref } from '@/lib/site/packages';

const PAGES: SitePageKey[] = ['home', ...PRODUCT_PAGES];
const PACKAGES = ['shown', 'none', 'unknown'] as const;

const hrefs = (links: SiteLink[]) => Object.fromEntries(links.map(({ key, href }) => [key, href]));

afterEach(() => {
    vi.unstubAllEnvs();
});

describe('siteHeaderLinks', () => {
    it('scrolls to the sections on the home page', () => {
        expect(siteHeaderLinks('home', 'el', '#paketa')).toEqual([
            { key: 'products', href: '#products' },
            { key: 'occasions', href: '#occasions' },
            { key: 'packages', href: '#paketa' },
            { key: 'partners', href: '#partners' },
        ]);
    });

    it('opens the home sections from another page, in its language', () => {
        expect(hrefs(siteHeaderLinks('socialFeed', 'el', '#paketa'))).toMatchObject({
            products: '/el#products',
            occasions: '/el#occasions',
            partners: '/el#partners',
        });
        expect(hrefs(siteHeaderLinks('invitation', 'en', '/#paketa')).products).toBe('/#products');
    });

    it('sends packages where it is told', () => {
        expect(hrefs(siteHeaderLinks('qr', 'el', '/el#paketa')).packages).toBe('/el#paketa');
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
        expect(siteCompanyLinks('el', '/el#paketa')).toEqual([
            { key: 'packages', href: '/el#paketa' },
            { key: 'faq', href: '#faq' },
        ]);
    });

    it('links it where the page shows', () => {
        expect(hrefs(siteCompanyLinks('el', '#paketa')).becomePartner).toBe('/el/epaggelmaties');
    });
});

describe('every link', () => {
    const all = locales.flatMap((locale) => [
        ...PAGES.flatMap((page) =>
            PACKAGES.flatMap((packages) => {
                const href = packagesHref(page, locale, packages);
                return [...siteHeaderLinks(page, locale, href), ...siteCompanyLinks(locale, href)];
            }),
        ),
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
