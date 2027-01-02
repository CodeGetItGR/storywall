'use client';

import { useLocale } from 'next-intl';
import { type ReactNode, useCallback, useMemo, useState } from 'react';

import { useAppConfig } from '@/hooks/useAppConfig';
import type { Locale } from '@/i18n/config';
import type { EventTypeConvention } from '@/lib/api/types';
import { eventTypeSlug } from '@/lib/eventTypeSlug';
import { replacePageUrl } from '@/lib/overlayHistory';
import { openingSale, pickedTypeUrl, saleFor } from '@/lib/site/eventType';
import { sitePrices, siteSales, type SiteTypeSale } from '@/lib/site/prices';
import { SiteSelectionContext } from '@/providers/site/SiteSelectionContext';

type SiteSelectionProviderProps = {
    children: ReactNode;
    // The event type in the address (?type=), as a slug.
    requested: string | null;
    // Null: the server couldn't read the prices, so the browser asks for them.
    sales: readonly SiteTypeSale[] | null;
};

// One event type for the whole public page. Its prices, products, designs and links all follow it.
export function SiteSelectionProvider({ children, requested, sales }: SiteSelectionProviderProps) {
    const locale = useLocale() as Locale;
    const { data } = useAppConfig({ enabled: sales === null });
    const known = useMemo(() => sales ?? siteSales(data ?? null), [data, sales]);
    const [picked, setPicked] = useState(requested);
    const opening = openingSale(known)?.eventType ?? null;

    // Nothing is fetched: every type's prices came with the page.
    const selectEventType = useCallback(
        (eventType: EventTypeConvention) => {
            setPicked(eventTypeSlug(eventType));
            replacePageUrl(pickedTypeUrl(window.location.href, eventType, opening));
        },
        [opening],
    );

    const value = useMemo(() => {
        const sale = saleFor(known, picked);
        return { sales: known, sale, prices: sitePrices(sale, locale), opening, selectEventType };
    }, [known, locale, opening, picked, selectEventType]);

    return <SiteSelectionContext.Provider value={value}>{children}</SiteSelectionContext.Provider>;
}
