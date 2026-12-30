'use client';

import { useSitePrices } from '@/hooks/useSitePrices';
import { SITE_SECTION } from '@/lib/site/links';
import { hasPackages, type SitePackages } from '@/lib/site/packages';

// While nothing is on sale the packages section is left out, and the links to it open the four products instead. The
// browser's prices count only where the browser also draws the section (SitePlansSection).
export function HomePackagesAnchor({ packages }: { packages: SitePackages }) {
    const prices = useSitePrices();
    const isShown = packages === 'unknown' ? hasPackages(prices) : packages === 'shown';
    return isShown ? null : <span className="absolute top-0 left-0" id={SITE_SECTION.packages} />;
}
