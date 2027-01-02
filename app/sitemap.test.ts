// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const serverPublicConfigGet = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/serverFetch', () => ({ serverPublicConfigGet: (...args: unknown[]) => serverPublicConfigGet(...args) }));
const fetchThemeCatalogue = vi.hoisted(() => vi.fn());
vi.mock('@/lib/invitation/serverThemeCatalogue', () => ({ fetchThemeCatalogue: () => fetchThemeCatalogue() }));

import sitemap from '@/app/sitemap';
import { getVendorPagePath, VENDOR_PAGE_TYPES } from '@/i18n/publicLocale';
import {
    forBusinessLanguageAlternates,
    invitationCatalogueLanguageAlternates,
    invitationThemeLanguageAlternates,
    landingLanguageAlternates,
    legalPageLanguageAlternates,
    productPageLanguageAlternates,
    qrWeddingLanguageAlternates,
    SITE_URL,
} from '@/lib/seo';

const LEGAL_URLS = [
    `${SITE_URL}/contact`,
    `${SITE_URL}/el/contact`,
    `${SITE_URL}/legal/terms`,
    `${SITE_URL}/el/legal/terms`,
    `${SITE_URL}/legal/privacy`,
    `${SITE_URL}/el/legal/privacy`,
    `${SITE_URL}/legal/cookies`,
    `${SITE_URL}/el/legal/cookies`,
    `${SITE_URL}/legal/withdrawal-terms`,
    `${SITE_URL}/el/legal/withdrawal-terms`,
    `${SITE_URL}/legal/community-guidelines`,
    `${SITE_URL}/el/legal/community-guidelines`,
];

// The product pages, English then Greek.
const PRODUCT_URLS = [
    `${SITE_URL}/digital-invitations`,
    `${SITE_URL}/el/ilektroniko-prosklitirio`,
    `${SITE_URL}/social-feed`,
    `${SITE_URL}/el/social-feed`,
    `${SITE_URL}/qr-photo-sharing`,
    `${SITE_URL}/el/qr-photo-upload`,
];

// Each vendor type's English page, then its Greek one.
const VENDOR_URLS = VENDOR_PAGE_TYPES.flatMap((type) => [
    `${SITE_URL}${getVendorPagePath(type, 'en')}`,
    `${SITE_URL}${getVendorPagePath(type, 'el')}`,
]);

// The invitation catalogue in English, then Greek.
const INVITATION_CATALOGUE_URLS = [`${SITE_URL}/invitations`, `${SITE_URL}/el/prosklitiria`];

describe('sitemap', () => {
    beforeEach(() => {
        fetchThemeCatalogue.mockResolvedValue([]);
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        serverPublicConfigGet.mockReset();
        fetchThemeCatalogue.mockReset();
    });

    // While the site builds, a second identical fetch waits for the first one's cache write.
    it('reads the config once', async () => {
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [{ eventTypeKey: 'WEDDING', isEnabled: true }] });
        await sitemap();
        expect(serverPublicConfigGet).toHaveBeenCalledTimes(1);
    });

    it('lists the landing, product, wedding QR, partner, vendor, every enabled ready occasion page and the legal pages', async () => {
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [{ eventTypeKey: 'WEDDING', isEnabled: true }] });
        const urls = (await sitemap()).map((entry) => entry.url);
        expect(urls).toEqual([
            SITE_URL,
            `${SITE_URL}/el`,
            ...PRODUCT_URLS,
            `${SITE_URL}/qr-code-for-wedding-photos`,
            `${SITE_URL}/el/qr-code-gamou`,
            `${SITE_URL}/for-business`,
            `${SITE_URL}/el/epaggelmaties`,
            ...VENDOR_URLS,
            `${SITE_URL}/weddings`,
            `${SITE_URL}/el/gamos`,
            ...INVITATION_CATALOGUE_URLS,
            ...LEGAL_URLS,
        ]);
    });

    it('gives each product page both language URLs, just under the landing', async () => {
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [] });
        const byUrl = new Map((await sitemap()).map((entry) => [entry.url, entry]));
        const invitation = byUrl.get(`${SITE_URL}/el/ilektroniko-prosklitirio`);
        expect(invitation?.alternates?.languages).toEqual(productPageLanguageAlternates('invitation'));
        expect(invitation?.priority).toBe(0.9);
    });

    it('leaves out the product pages on the production site before launch', async () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [] });
        const urls = (await sitemap()).map((entry) => entry.url);
        expect(urls.filter((url) => PRODUCT_URLS.includes(url))).toEqual([]);
    });

    it('gives the landing and partner pages their language alternates', async () => {
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [] });
        const byUrl = new Map((await sitemap()).map((entry) => [entry.url, entry]));
        expect(byUrl.get(`${SITE_URL}/el`)?.alternates?.languages).toEqual(landingLanguageAlternates());
        expect(byUrl.get(`${SITE_URL}/el/epaggelmaties`)?.alternates?.languages).toEqual(forBusinessLanguageAlternates());
        expect(byUrl.get(`${SITE_URL}/el/epaggelmaties/fotografoi-gamou`)?.alternates?.languages).toEqual({
            en: `${SITE_URL}/for-business/wedding-photographers`,
            el: `${SITE_URL}/el/epaggelmaties/fotografoi-gamou`,
            'x-default': `${SITE_URL}/for-business/wedding-photographers`,
        });
    });

    it('leaves out the occasion pages not launched yet on the production site', async () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        serverPublicConfigGet.mockResolvedValue({
            eventTypes: [
                { eventTypeKey: 'WEDDING', isEnabled: true },
                { eventTypeKey: 'BAPTISM', isEnabled: true },
            ],
        });
        const urls = (await sitemap()).map((entry) => entry.url);
        expect(urls).toEqual([
            SITE_URL,
            `${SITE_URL}/el`,
            `${SITE_URL}/qr-code-for-wedding-photos`,
            `${SITE_URL}/el/qr-code-gamou`,
            ...VENDOR_URLS,
            `${SITE_URL}/weddings`,
            `${SITE_URL}/el/gamos`,
            ...LEGAL_URLS,
        ]);
    });

    it('gives each legal page both language URLs', async () => {
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [] });
        const byUrl = new Map((await sitemap()).map((entry) => [entry.url, entry]));
        expect(byUrl.get(`${SITE_URL}/el/legal/privacy`)?.alternates?.languages).toEqual(legalPageLanguageAlternates('/legal/privacy'));
        expect(legalPageLanguageAlternates('/legal/privacy')).toEqual({
            en: `${SITE_URL}/legal/privacy`,
            el: `${SITE_URL}/el/legal/privacy`,
            'x-default': `${SITE_URL}/legal/privacy`,
        });
    });

    it('gives the wedding QR pages their language alternates', async () => {
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [{ eventTypeKey: 'WEDDING', isEnabled: true }] });
        const byUrl = new Map((await sitemap()).map((entry) => [entry.url, entry]));
        expect(byUrl.get(`${SITE_URL}/qr-code-for-wedding-photos`)?.alternates?.languages).toEqual(qrWeddingLanguageAlternates());
        expect(byUrl.get(`${SITE_URL}/el/qr-code-gamou`)?.alternates?.languages).toEqual(qrWeddingLanguageAlternates());
    });

    it('leaves out the wedding QR pages while weddings are off', async () => {
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [{ eventTypeKey: 'WEDDING', isEnabled: false }] });
        const urls = (await sitemap()).map((entry) => entry.url);
        expect(urls).not.toContain(`${SITE_URL}/qr-code-for-wedding-photos`);
        expect(urls).not.toContain(`${SITE_URL}/el/qr-code-gamou`);
    });

    it('lists every active theme page in both languages with their alternates', async () => {
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [] });
        fetchThemeCatalogue.mockResolvedValue([{ slug: 'olive', name: 'Olive', eventType: 'WEDDING', cardColor: null, cardThumbUrl: null }]);
        const byUrl = new Map((await sitemap()).map((entry) => [entry.url, entry]));
        expect(byUrl.get(`${SITE_URL}/invitations`)?.alternates?.languages).toEqual(invitationCatalogueLanguageAlternates());
        expect(byUrl.get(`${SITE_URL}/invitations/olive`)?.alternates?.languages).toEqual(invitationThemeLanguageAlternates('olive'));
        expect(byUrl.get(`${SITE_URL}/el/prosklitiria/olive`)?.alternates?.languages).toEqual({
            en: `${SITE_URL}/invitations/olive`,
            el: `${SITE_URL}/el/prosklitiria/olive`,
            'x-default': `${SITE_URL}/invitations/olive`,
        });
    });

    it('keeps the invitation catalogue when the themes cannot be read', async () => {
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [] });
        fetchThemeCatalogue.mockRejectedValue(new Error('down'));
        const urls = (await sitemap()).map((entry) => entry.url);
        expect(urls).toEqual(expect.arrayContaining(INVITATION_CATALOGUE_URLS));
        expect(urls.some((url) => url.includes('/invitations/'))).toBe(false);
    });

    it('leaves out the invitation pages on the production site before launch', async () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        serverPublicConfigGet.mockResolvedValue({ eventTypes: [] });
        fetchThemeCatalogue.mockResolvedValue([{ slug: 'olive', name: 'Olive', eventType: 'WEDDING', cardColor: null, cardThumbUrl: null }]);
        const urls = (await sitemap()).map((entry) => entry.url);
        expect(urls.some((url) => url.includes('invitations') || url.includes('prosklitiria'))).toBe(false);
        expect(fetchThemeCatalogue).not.toHaveBeenCalled();
    });

    it('keeps every ready occasion when the config cannot be read', async () => {
        serverPublicConfigGet.mockRejectedValue(new Error('down'));
        const urls = (await sitemap()).map((entry) => entry.url);
        expect(urls).toContain(`${SITE_URL}/baptisms`);
        expect(urls).toContain(`${SITE_URL}/el/vaptisi`);
        expect(urls).toContain(`${SITE_URL}/el/qr-code-gamou`);
    });
});
