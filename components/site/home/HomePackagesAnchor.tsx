'use client';

import { useSitePrices } from '@/hooks/useSitePrices';
import { hasPackages } from '@/lib/site/home/sections';
import { SITE_SECTION } from '@/lib/site/links';

// While nothing is on sale the packages section is left out, and the links to it open the four products instead.
export function HomePackagesAnchor() {
    return hasPackages(useSitePrices()) ? null : <span className="absolute top-0 left-0" id={SITE_SECTION.packages} />;
}
