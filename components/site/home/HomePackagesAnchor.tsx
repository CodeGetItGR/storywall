'use client';

import { useSiteSelection } from '@/hooks/useSiteSelection';
import { SITE_SECTION } from '@/lib/site/links';

// While nothing is on sale the packages section is left out, and the links to it open the four products instead.
export function HomePackagesAnchor() {
    const { eventType } = useSiteSelection();
    return eventType ? null : <span className="absolute top-0 left-0" id={SITE_SECTION.packages} />;
}
