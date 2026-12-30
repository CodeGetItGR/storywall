import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto } from '@/lib/api/types';
import { siteHomeSectionHref, type SitePageKey } from '@/lib/site/links';
import { type SitePrices, sitePrices } from '@/lib/site/prices';
import type { SiteProduct } from '@/lib/site/products';

// The products with a card of their own in the packages section, in order. "All four" has its own row.
export const PACKAGE_PRODUCTS = ['INVITATION', 'FEED', 'QR', 'WISHBOOK'] as const satisfies readonly SiteProduct[];

// Whether the packages section has a card to show.
export function hasPackages({ bundle, products }: SitePrices): boolean {
    return bundle !== null || PACKAGE_PRODUCTS.some((product) => products[product]);
}

// What the server knows about the packages section when it sends the page. `unknown`: the backend didn't answer, so the
// browser asks again and the section may still come.
export type SitePackages = 'shown' | 'none' | 'unknown';

export function sitePackages(config: AppConfigResponseDto | null, locale: Locale): SitePackages {
    if (!config) return 'unknown';
    return hasPackages(sitePrices(config, locale)) ? 'shown' : 'none';
}

// The pages with a packages section of their own. The invitation page has a price box instead.
const PAGES_WITH_PACKAGES: readonly SitePageKey[] = ['socialFeed', 'qr'];

// Where "packages and pricing" goes, on every page. Only to a section the server has sent, so it is never missing; else to
// the home page, which always has a place for it (HomePackagesAnchor).
export function packagesHref(page: SitePageKey, locale: Locale, packages: SitePackages): string {
    const isHere = packages === 'shown' && PAGES_WITH_PACKAGES.includes(page);
    return siteHomeSectionHref('packages', isHere ? 'home' : page, locale);
}

// The same for a page's own "see the packages" button. Null: nothing is on sale, so there is no button.
export function packagesButtonHref(page: SitePageKey, locale: Locale, packages: SitePackages): string | null {
    return packages === 'none' ? null : packagesHref(page, locale, packages);
}
