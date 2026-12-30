'use client';

import type { ReactNode } from 'react';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { useSitePrices } from '@/hooks/useSitePrices';
import { landingClickAttributes } from '@/lib/landingTracking';
import { SITE_SECTION } from '@/lib/site/links';

// Opens the page's plans. Left out while nothing is on sale, as they are.
export function PackagesButton({ children, className }: { children: ReactNode; className?: string }) {
    const { bundle, products } = useSitePrices();
    if (!bundle && Object.keys(products).length === 0) return null;

    return (
        <SiteButton
            arrow
            className={className}
            href={`#${SITE_SECTION.packages}`}
            size="product"
            variant="secondary"
            {...landingClickAttributes({ event: 'plans', placement: 'final_cta' })}
        >
            {children}
        </SiteButton>
    );
}
