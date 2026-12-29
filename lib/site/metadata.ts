import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import type { Locale } from '@/i18n/config';
import type { ProductPage } from '@/i18n/publicLocale';
import { getLandingMetadata } from '@/lib/landingMetadata';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { buildLandingMetadata, buildProductPageMetadata } from '@/lib/seo';
import type { SitePageKey } from '@/lib/site/links';

// Each page's own message namespace.
export const SITE_NAMESPACE = {
    home: 'SiteHome',
    invitation: 'SiteInvitation',
    socialFeed: 'SiteSocialFeed',
    qr: 'SiteQr',
} as const satisfies Record<SitePageKey, string>;

// The page's title and description, for its metadata and its search data.
export async function getSiteCopy(page: SitePageKey, locale: Locale): Promise<{ title: string; description: string }> {
    const t = await getTranslations({ locale, namespace: SITE_NAMESPACE[page] });
    return { title: t('meta.title'), description: t('meta.description') };
}

// The home page changes its title at the same moment as its content. The share picture stays today's.
export async function getSiteHomeMetadata(locale: Locale): Promise<Metadata> {
    if (!showsNewLanding()) return getLandingMetadata(locale);
    const t = await getTranslations({ locale, namespace: 'LandingPage.meta' });
    return buildLandingMetadata(locale, { ...(await getSiteCopy('home', locale)), siteName: t('siteName'), imageAlt: t('imageAlt') });
}

// Empty while the page is not live: the route answers 404. The share picture is the route's own opengraph-image.
export async function getProductPageMetadata(page: ProductPage, locale: Locale): Promise<Metadata> {
    if (!showsNewLanding()) return {};
    const t = await getTranslations({ locale, namespace: 'LandingPage.meta' });
    const copy = { ...(await getSiteCopy(page, locale)), siteName: t('siteName'), imageAlt: await getSiteHeading(page, locale) };
    return buildProductPageMetadata(page, locale, copy);
}

// The page's h1 as plain words.
export async function getSiteHeading(page: ProductPage, locale: Locale): Promise<string> {
    const t = await getTranslations({ locale, namespace: SITE_NAMESPACE[page] });
    return (t.raw('h1') as string).replace(/<[^>]+>/g, '');
}
