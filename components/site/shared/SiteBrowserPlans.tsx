'use client';

import { SitePlans } from '@/components/site/shared/SitePlans';
import { useSitePrices } from '@/hooks/useSitePrices';

// The plans of a page the server rendered without prices.
export function SiteBrowserPlans({ size }: { size: 'home' | 'product' }) {
    return <SitePlans prices={useSitePrices()} size={size} />;
}
