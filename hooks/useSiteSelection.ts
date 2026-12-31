import { useCallback, useContext } from 'react';

import { siteTypeHref } from '@/lib/site/eventType';
import type { SiteProduct } from '@/lib/site/products';
import { SiteSelectionContext } from '@/providers/site/SiteSelectionContext';

// The event type picked on a public page, and what it costs. No prices until they are known.
export function useSiteSelection() {
    const { opening, prices, sale, sales, selectEventType } = useContext(SiteSelectionContext);
    const eventType = sale?.eventType ?? null;

    // A link with the picked type in it (siteTypeHref).
    const hrefFor = useCallback((href: string) => siteTypeHref(href, eventType, opening), [eventType, opening]);
    // Whether the page talks about a product. While nothing is on sale it still shows the four, but never "all four
    // together": that one is only offered with a price (owner, 2026-12-30).
    const isOffered = useCallback((product: SiteProduct) => (sale ? product in prices.products : product !== 'ALL'), [prices, sale]);

    return { eventType, hrefFor, isOffered, prices, sales, selectEventType };
}
