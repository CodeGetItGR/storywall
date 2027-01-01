import { createContext } from 'react';

import type { EventTypeConvention } from '@/lib/api/types';
import { NO_SITE_PRICES, type SitePrices, type SiteTypeSale } from '@/lib/site/prices';

export type SiteSelectionContextValue = {
    // What each event type on sale costs, in the site's order.
    sales: readonly SiteTypeSale[];
    // The picked one, and what the page shows of it. Null: nothing is on sale, or it isn't known yet.
    sale: SiteTypeSale | null;
    prices: SitePrices;
    // The one the pages open on.
    opening: EventTypeConvention | null;
    selectEventType: (eventType: EventTypeConvention) => void;
};

export const SiteSelectionContext = createContext<SiteSelectionContextValue>({
    sales: [],
    sale: null,
    prices: NO_SITE_PRICES,
    opening: null,
    selectEventType: () => {},
});
