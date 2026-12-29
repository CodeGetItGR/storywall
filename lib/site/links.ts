import type { Locale } from '@/i18n/config';
import { getForBusinessPath, getProductPagePath, getPublicLandingPath, PRODUCT_PAGES, type ProductPage } from '@/i18n/publicLocale';
import type { EventTypeConvention } from '@/lib/api/types';
import { showsForBusinessHub } from '@/lib/forBusinessRelease';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { findOccasion, occasionPath } from '@/lib/occasions/occasions';

export type SiteLink = { key: string; href: string | null }; // null: the page isn't live, draw the words as plain text
export type SitePageKey = 'home' | ProductPage;

// The section ids the links point at.
export const SITE_SECTION = {
    products: 'products',
    showcase: 'sxedia',
    occasions: 'occasions',
    packages: 'paketa',
    partners: 'partners',
    faq: 'faq',
} as const;

// The pages with a packages section of their own. The invitation page has a price box instead.
const PAGES_WITH_PACKAGES: readonly SitePageKey[] = ['home', 'socialFeed', 'qr'];

// The occasions the site names, in order. Corporate events are left out until there is something to sell.
const SITE_OCCASIONS = ['WEDDING', 'BAPTISM', 'GENDER_REVEAL', 'PRIVATE_PARTY'] as const satisfies readonly EventTypeConvention[];

function homeSectionHref(section: keyof typeof SITE_SECTION, page: SitePageKey, locale: Locale): string {
    const anchor = `#${SITE_SECTION[section]}`;
    return page === 'home' ? anchor : `${getPublicLandingPath(locale)}${anchor}`;
}

function packagesHref(page: SitePageKey, locale: Locale): string {
    return PAGES_WITH_PACKAGES.includes(page) ? `#${SITE_SECTION.packages}` : homeSectionHref('packages', page, locale);
}

export function siteHeaderLinks(page: SitePageKey, locale: Locale): SiteLink[] {
    return [
        { key: 'products', href: homeSectionHref('products', page, locale) },
        { key: 'occasions', href: homeSectionHref('occasions', page, locale) },
        { key: 'packages', href: packagesHref(page, locale) },
        { key: 'partners', href: homeSectionHref('partners', page, locale) },
    ];
}

// The guest book has no page yet.
export function siteProductLinks(locale: Locale): SiteLink[] {
    const live = showsNewLanding();
    return [...PRODUCT_PAGES.map((page) => ({ key: page, href: live ? getProductPagePath(page, locale) : null })), { key: 'wishbook', href: null }];
}

// live: the event types whose page renders right now (loadLiveOccasions).
export function siteOccasionLinks(locale: Locale, live: readonly EventTypeConvention[]): SiteLink[] {
    return SITE_OCCASIONS.map((eventType) => {
        const occasion = live.includes(eventType) ? findOccasion(eventType) : null;
        return { key: eventType, href: occasion ? occasionPath(occasion, locale) : null };
    });
}

// The footer's StoryWall column, without the log-in link. Every page has its own questions.
export function siteCompanyLinks(page: SitePageKey, locale: Locale): SiteLink[] {
    return [
        { key: 'packages', href: packagesHref(page, locale) },
        { key: 'faq', href: `#${SITE_SECTION.faq}` },
        ...(showsForBusinessHub() ? [{ key: 'becomePartner', href: getForBusinessPath(locale) }] : []),
    ];
}
