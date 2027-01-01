import { isPublicLandingPath, productPageForPath } from '@/i18n/publicLocale';
import type { EventTypeConvention } from '@/lib/api/types';
import { CREATE_EVENT_TYPE_PARAM } from '@/lib/createEventSteps';
import { eventTypeSlug, normalizeEventTypeSlug } from '@/lib/eventTypeSlug';
import { routes } from '@/lib/routes';
import type { SiteTypeSale } from '@/lib/site/prices';

export type SitePageSearchParams = Promise<Record<string, string | string[] | undefined>>;

// The event type a public page was asked for (?type=birthday), as a slug.
export async function requestedEventType(searchParams: SitePageSearchParams): Promise<string | null> {
    const value = (await searchParams)[CREATE_EVENT_TYPE_PARAM];
    return normalizeEventTypeSlug((Array.isArray(value) ? value[0] : value) ?? null);
}

// The one the pages open on: weddings, or the first on sale. Search engines see its prices.
export function openingSale(sales: readonly SiteTypeSale[]): SiteTypeSale | null {
    return sales.find(({ eventType }) => eventType === 'WEDDING') ?? sales[0] ?? null;
}

// The one asked for, while it is on sale.
export function saleFor(sales: readonly SiteTypeSale[], slug: string | null): SiteTypeSale | null {
    return sales.find(({ eventType }) => eventTypeSlug(eventType) === slug) ?? openingSale(sales);
}

const BASE = 'https://site.invalid';

// A link of a public page, on the event type picked there. The create page always gets it; our other public pages only when
// it isn't the one they open on. Every other link, and one that names a type itself, stays as it is.
export function siteTypeHref(href: string, eventType: EventTypeConvention | null, opening: EventTypeConvention | null): string {
    if (!eventType || !href.startsWith('/')) return href;
    const url = new URL(href, BASE);
    const isCreate = url.pathname === routes.events.new();
    const isSitePage = isPublicLandingPath(url.pathname) || productPageForPath(url.pathname) !== null;
    if (url.origin !== BASE || url.searchParams.has(CREATE_EVENT_TYPE_PARAM)) return href;
    if (!isCreate && !(isSitePage && eventType !== opening)) return href;
    url.searchParams.set(CREATE_EVENT_TYPE_PARAM, eventTypeSlug(eventType));
    return `${url.pathname}${url.search}${url.hash}`;
}

// The page's own address with the picked type, and everything else in it kept.
export function pickedTypeUrl(href: string, eventType: EventTypeConvention, opening: EventTypeConvention | null): string {
    const url = new URL(href);
    if (eventType === opening) url.searchParams.delete(CREATE_EVENT_TYPE_PARAM);
    else url.searchParams.set(CREATE_EVENT_TYPE_PARAM, eventTypeSlug(eventType));
    return `${url.pathname}${url.search}${url.hash}`;
}
