import { describe, expect, it } from 'vitest';

import {
    getForBusinessPath,
    getInvitationCataloguePath,
    getInvitationThemePath,
    getLegalPagePath,
    getProductPagePath,
    getQrWeddingPath,
    getVendorPagePath,
    invitationPageForPath,
    isForBusinessPath,
    isQrWeddingPath,
    legalPageForPath,
    localizeLegalHref,
    PRODUCT_PAGES,
    productPageForPath,
    publicPageLocale,
    publicTwinPath,
    VENDOR_PAGE_SLUGS,
    VENDOR_PAGE_TYPES,
    vendorPageForPath,
    vendorPageTypeForSlug,
} from '@/i18n/publicLocale';

describe('getForBusinessPath', () => {
    it('gives each locale its own slug', () => {
        expect(getForBusinessPath('en')).toBe('/for-business');
        expect(getForBusinessPath('el')).toBe('/el/epaggelmaties');
    });
});

describe('isForBusinessPath', () => {
    it('matches only the two partner page URLs', () => {
        expect(isForBusinessPath('/for-business')).toBe(true);
        expect(isForBusinessPath('/el/epaggelmaties')).toBe(true);
        expect(isForBusinessPath('/el/for-business')).toBe(false);
        expect(isForBusinessPath('/en/epaggelmaties')).toBe(false);
        expect(isForBusinessPath(null)).toBe(false);
    });
});

describe('getQrWeddingPath', () => {
    it('gives each locale its own slug', () => {
        expect(getQrWeddingPath('en')).toBe('/qr-code-for-wedding-photos');
        expect(getQrWeddingPath('el')).toBe('/el/qr-code-gamou');
    });
});

describe('isQrWeddingPath', () => {
    it('matches only the two wedding QR URLs', () => {
        expect(isQrWeddingPath('/qr-code-for-wedding-photos')).toBe(true);
        expect(isQrWeddingPath('/el/qr-code-gamou')).toBe(true);
        expect(isQrWeddingPath('/en/qr-code-for-wedding-photos')).toBe(false);
        expect(isQrWeddingPath('/el/qr-code-for-wedding-photos')).toBe(false);
        expect(isQrWeddingPath(null)).toBe(false);
    });
});

describe('vendor pages', () => {
    it('puts each vendor page under the partner page in its language', () => {
        expect(getVendorPagePath('PHOTOGRAPHER', 'en')).toBe('/for-business/wedding-photographers');
        expect(getVendorPagePath('VENUE', 'el')).toBe('/el/epaggelmaties/xoroi-dexioseon');
    });

    it('gives every type a unique slug per language', () => {
        for (const locale of ['en', 'el'] as const) {
            const slugs = VENDOR_PAGE_TYPES.map((type) => VENDOR_PAGE_SLUGS[type][locale]);
            expect(new Set(slugs).size).toBe(slugs.length);
        }
    });

    it('reads the type from a slug only in its own language', () => {
        expect(vendorPageTypeForSlug('dj-gamou', 'el')).toBe('MUSIC');
        expect(vendorPageTypeForSlug('dj-gamou', 'en')).toBeNull();
        expect(vendorPageTypeForSlug('wedding-planners', 'el')).toBe('PLANNER');
    });

    it('reads the type and language from a URL', () => {
        expect(vendorPageForPath('/for-business/wedding-djs')).toEqual({ type: 'MUSIC', locale: 'en' });
        expect(vendorPageForPath('/el/epaggelmaties/fotografoi-gamou')).toEqual({ type: 'PHOTOGRAPHER', locale: 'el' });
        expect(vendorPageForPath('/for-business/fotografoi-gamou')).toBeNull();
        expect(vendorPageForPath(null)).toBeNull();
    });
});

describe('publicPageLocale', () => {
    it('reads the locale from the landing and partner URLs', () => {
        expect(publicPageLocale('/')).toBe('en');
        expect(publicPageLocale('/el')).toBe('el');
        expect(publicPageLocale('/for-business')).toBe('en');
        expect(publicPageLocale('/el/epaggelmaties')).toBe('el');
    });

    it('reads the locale from the vendor page URLs', () => {
        expect(publicPageLocale('/for-business/wedding-planners')).toBe('en');
        expect(publicPageLocale('/el/epaggelmaties/wedding-planners')).toBe('el');
    });

    it('reads the locale from the wedding QR URLs', () => {
        expect(publicPageLocale('/qr-code-for-wedding-photos')).toBe('en');
        expect(publicPageLocale('/el/qr-code-gamou')).toBe('el');
        expect(publicPageLocale('/en/qr-code-gamou')).toBeNull();
    });

    it('is null everywhere else', () => {
        expect(publicPageLocale('/feed')).toBeNull();
        expect(publicPageLocale('/el/for-business')).toBeNull();
        expect(publicPageLocale('/partners/abc')).toBeNull();
    });
});

describe('publicTwinPath', () => {
    it('maps the landing to the landing', () => {
        expect(publicTwinPath('/', 'el')).toBe('/el');
        expect(publicTwinPath('/el', 'en')).toBe('/');
    });

    it('maps the partner page to the partner page', () => {
        expect(publicTwinPath('/for-business', 'el')).toBe('/el/epaggelmaties');
        expect(publicTwinPath('/el/epaggelmaties', 'en')).toBe('/for-business');
    });

    it('maps a vendor page to the same type in the other language', () => {
        expect(publicTwinPath('/for-business/wedding-venues', 'el')).toBe('/el/epaggelmaties/xoroi-dexioseon');
        expect(publicTwinPath('/el/epaggelmaties/dj-gamou', 'en')).toBe('/for-business/wedding-djs');
    });

    it('maps a legal page to the same page', () => {
        expect(publicTwinPath('/legal/terms', 'el')).toBe('/el/legal/terms');
        expect(publicTwinPath('/el/contact', 'en')).toBe('/contact');
    });

    it('is null for any other page', () => {
        expect(publicTwinPath('/feed', 'el')).toBeNull();
        expect(publicTwinPath(null, 'el')).toBeNull();
    });
});

describe('getLegalPagePath', () => {
    it('puts the Greek page under /el', () => {
        expect(getLegalPagePath('/legal/privacy', 'en')).toBe('/legal/privacy');
        expect(getLegalPagePath('/legal/privacy', 'el')).toBe('/el/legal/privacy');
        expect(getLegalPagePath('/contact', 'el')).toBe('/el/contact');
    });
});

describe('legalPageForPath', () => {
    it('reads the page and language from either URL', () => {
        expect(legalPageForPath('/legal/cookies')).toEqual({ path: '/legal/cookies', locale: 'en' });
        expect(legalPageForPath('/el/legal/cookies')).toEqual({ path: '/legal/cookies', locale: 'el' });
        expect(legalPageForPath('/el/contact')).toEqual({ path: '/contact', locale: 'el' });
    });

    it('is null everywhere else', () => {
        expect(legalPageForPath('/en/legal/cookies')).toBeNull();
        expect(legalPageForPath('/el/legal')).toBeNull();
        expect(legalPageForPath('/report-content')).toBeNull();
        expect(legalPageForPath('/el/gamos')).toBeNull();
    });
});

describe('localizeLegalHref', () => {
    it('moves a legal link to the language, keeping its query and hash', () => {
        expect(localizeLegalHref('/legal/cookies', 'el')).toBe('/el/legal/cookies');
        expect(localizeLegalHref('/legal/withdrawal-terms?version=2026-10-28', 'el')).toBe('/el/legal/withdrawal-terms?version=2026-10-28');
        expect(localizeLegalHref('/legal/community-guidelines#section-3', 'el')).toBe('/el/legal/community-guidelines#section-3');
        expect(localizeLegalHref('/legal/cookies', 'en')).toBe('/legal/cookies');
    });

    it('leaves every other link alone', () => {
        expect(localizeLegalHref('/report-content', 'el')).toBe('/report-content');
        expect(localizeLegalHref('/legal/cookies-old', 'el')).toBe('/legal/cookies-old');
        expect(localizeLegalHref('/', 'el')).toBe('/');
    });
});

describe('invitation pages', () => {
    it('gives each locale its own catalogue URL with the theme slug under it', () => {
        expect(getInvitationCataloguePath('en')).toBe('/invitations');
        expect(getInvitationCataloguePath('el')).toBe('/el/prosklitiria');
        expect(getInvitationThemePath('olive', 'en')).toBe('/invitations/olive');
        expect(getInvitationThemePath('olive', 'el')).toBe('/el/prosklitiria/olive');
    });

    it('reads the page and language from either URL', () => {
        expect(invitationPageForPath('/invitations')).toEqual({ locale: 'en', themeSlug: null });
        expect(invitationPageForPath('/el/prosklitiria/olive')).toEqual({ locale: 'el', themeSlug: 'olive' });
    });

    it('is null everywhere else', () => {
        expect(invitationPageForPath('/el/invitations')).toBeNull();
        expect(invitationPageForPath('/prosklitiria')).toBeNull();
        expect(invitationPageForPath('/invitations/olive/extra')).toBeNull();
        expect(invitationPageForPath('/invitations-old')).toBeNull();
        expect(invitationPageForPath(null)).toBeNull();
    });

    it('sets the page language and maps each page to its twin', () => {
        expect(publicPageLocale('/invitations/olive')).toBe('en');
        expect(publicPageLocale('/el/prosklitiria')).toBe('el');
        expect(publicTwinPath('/invitations', 'el')).toBe('/el/prosklitiria');
        expect(publicTwinPath('/el/prosklitiria/olive', 'en')).toBe('/invitations/olive');
    });
});

describe('product pages', () => {
    const PATHS = [
        ['invitation', '/digital-invitations', '/el/ilektroniko-prosklitirio'],
        ['socialFeed', '/social-feed', '/el/social-feed'],
        ['qr', '/qr-photo-sharing', '/el/qr-photo-upload'],
    ] as const;

    it('covers every product page', () => {
        expect(PATHS.map(([page]) => page)).toEqual(PRODUCT_PAGES);
    });

    it.each(PATHS)('gives %s its address, language and twin', (page, en, el) => {
        expect(getProductPagePath(page, 'en')).toBe(en);
        expect(getProductPagePath(page, 'el')).toBe(el);
        expect(productPageForPath(en)).toEqual({ page, locale: 'en' });
        expect(productPageForPath(el)).toEqual({ page, locale: 'el' });
        expect(publicPageLocale(en)).toBe('en');
        expect(publicPageLocale(el)).toBe('el');
        expect(publicTwinPath(en, 'el')).toBe(el);
        expect(publicTwinPath(el, 'en')).toBe(en);
    });

    it('is null for a slug under the wrong language', () => {
        expect(productPageForPath('/el/digital-invitations')).toBeNull();
        expect(productPageForPath(null)).toBeNull();
        expect(publicPageLocale('/el/digital-invitations')).toBeNull();
        expect(publicTwinPath('/el/digital-invitations', 'en')).toBeNull();
    });
});
