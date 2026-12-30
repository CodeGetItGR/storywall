import type { MetadataRoute } from 'next';

import { defaultLocale, locales } from '@/i18n/config';
import {
    getForBusinessPath,
    getInvitationCataloguePath,
    getInvitationThemePath,
    getLegalPagePath,
    getProductPagePath,
    getPublicLandingPath,
    getQrWeddingPath,
    getVendorPagePath,
    LEGAL_PAGE_PATHS,
    PRODUCT_PAGES,
    VENDOR_PAGE_TYPES,
} from '@/i18n/publicLocale';
import { endpoints } from '@/lib/api/endpoints';
import { serverPublicConfigGet } from '@/lib/api/serverFetch';
import type { AppConfigResponseDto } from '@/lib/api/types';
import { showsForBusinessHub } from '@/lib/forBusinessRelease';
import { fetchThemeCatalogue } from '@/lib/invitation/serverThemeCatalogue';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { liveOccasionsInConfig, occasionLanguageAlternates, occasionPath } from '@/lib/occasions/occasions';
import { qrWeddingPageLive } from '@/lib/qrWeddingPage';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';
import {
    absoluteUrl,
    forBusinessLanguageAlternates,
    invitationCatalogueLanguageAlternates,
    invitationThemeLanguageAlternates,
    landingLanguageAlternates,
    legalPageLanguageAlternates,
    productPageLanguageAlternates,
    qrWeddingLanguageAlternates,
    vendorPageLanguageAlternates,
} from '@/lib/seo';
import { showsUnreleasedPages } from '@/lib/unreleasedPages';

// One config read for every gate below. While the site builds, a second identical fetch waits for the
// first one's cache write, and on Vercel that held the sitemap past the build's 60-second page limit.
async function loadConfig(): Promise<AppConfigResponseDto | null> {
    try {
        return await serverPublicConfigGet<AppConfigResponseDto>(endpoints.config.get, defaultLocale);
    } catch {
        return null;
    }
}

// Every active theme's slug, or none when the backend can't answer: the catalogue page itself still goes in.
async function loadThemeSlugs(): Promise<string[]> {
    try {
        return (await fetchThemeCatalogue()).map((theme) => theme.slug);
    } catch {
        return [];
    }
}

// Only the public landing, product, wedding QR, partner, vendor type, occasion, invitation theme, contact and legal pages are indexable. Every
// other route is either behind a session or a tokenised guest link, so it stays out on purpose.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [config, themeSlugs] = await Promise.all([loadConfig(), showsSaveMyDate() ? loadThemeSlugs() : Promise.resolve([])]);

    const landingLanguages = landingLanguageAlternates();
    const landing: MetadataRoute.Sitemap = locales.map((locale) => ({
        url: absoluteUrl(getPublicLandingPath(locale)),
        changeFrequency: 'weekly',
        priority: 1,
        alternates: { languages: landingLanguages },
    }));

    const productPages: MetadataRoute.Sitemap = (showsNewLanding() ? PRODUCT_PAGES : []).flatMap((page) => {
        const languages = productPageLanguageAlternates(page);
        return locales.map((locale) => ({
            url: absoluteUrl(getProductPagePath(page, locale)),
            changeFrequency: 'weekly' as const,
            priority: 0.9,
            alternates: { languages },
        }));
    });

    const qrWeddingLanguages = qrWeddingLanguageAlternates();
    const qrWedding: MetadataRoute.Sitemap = (qrWeddingPageLive(config) ? locales : []).map((locale) => ({
        url: absoluteUrl(getQrWeddingPath(locale)),
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: { languages: qrWeddingLanguages },
    }));

    const forBusinessLanguages = forBusinessLanguageAlternates();
    const forBusiness: MetadataRoute.Sitemap = (showsForBusinessHub() ? locales : []).map((locale) => ({
        url: absoluteUrl(getForBusinessPath(locale)),
        changeFrequency: 'monthly',
        priority: 0.8,
        alternates: { languages: forBusinessLanguages },
    }));

    const vendorPages: MetadataRoute.Sitemap = (showsUnreleasedPages() ? VENDOR_PAGE_TYPES : []).flatMap((type) => {
        const languages = vendorPageLanguageAlternates(type);
        return locales.map((locale) => ({
            url: absoluteUrl(getVendorPagePath(type, locale)),
            changeFrequency: 'monthly' as const,
            priority: 0.7,
            alternates: { languages },
        }));
    });

    const occasions: MetadataRoute.Sitemap = liveOccasionsInConfig(config).flatMap((occasion) => {
        const languages = occasionLanguageAlternates(occasion);
        return locales.map((locale) => ({
            url: absoluteUrl(occasionPath(occasion, locale)),
            changeFrequency: 'weekly' as const,
            priority: 0.8,
            alternates: { languages },
        }));
    });

    const invitationCatalogueLanguages = invitationCatalogueLanguageAlternates();
    const invitationCatalogue: MetadataRoute.Sitemap = (showsSaveMyDate() ? locales : []).map((locale) => ({
        url: absoluteUrl(getInvitationCataloguePath(locale)),
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: { languages: invitationCatalogueLanguages },
    }));

    const invitationThemes: MetadataRoute.Sitemap = themeSlugs.flatMap((slug) => {
        const languages = invitationThemeLanguageAlternates(slug);
        return locales.map((locale) => ({
            url: absoluteUrl(getInvitationThemePath(slug, locale)),
            changeFrequency: 'weekly' as const,
            priority: 0.6,
            alternates: { languages },
        }));
    });

    const legal: MetadataRoute.Sitemap = LEGAL_PAGE_PATHS.flatMap((path) => {
        const languages = legalPageLanguageAlternates(path);
        return locales.map((locale) => ({
            url: absoluteUrl(getLegalPagePath(path, locale)),
            changeFrequency: 'monthly' as const,
            priority: 0.3,
            alternates: { languages },
        }));
    });

    return [
        ...landing,
        ...productPages,
        ...qrWedding,
        ...forBusiness,
        ...vendorPages,
        ...occasions,
        ...invitationCatalogue,
        ...invitationThemes,
        ...legal,
    ];
}
