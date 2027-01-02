import type { Locale } from '@/i18n/config';
import { siteHomeSectionHref, type SitePageKey } from '@/lib/site/links';
import type { SiteTypeSale } from '@/lib/site/prices';

// What the server knows about the packages section when it sends the page. `unknown`: the backend didn't answer, so the
// browser asks again and the section may still come.
export type SitePackages = 'shown' | 'none' | 'unknown';

// sales: null when the backend didn't answer.
export function sitePackages(sales: readonly SiteTypeSale[] | null): SitePackages {
    if (!sales) return 'unknown';
    return sales.length > 0 ? 'shown' : 'none';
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
