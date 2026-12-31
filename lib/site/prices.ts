import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto, EventTypeConvention } from '@/lib/api/types';
import { promotedOptionAmountMinor } from '@/lib/billing';
import { numberFormat } from '@/lib/format';
import { enabledModuleKeys } from '@/lib/planModules';
import { liveInitialOptions, publicAssignablePlans } from '@/lib/planTiers';
import { planProduct, SITE_PRODUCTS, type SiteProduct } from '@/lib/site/products';

// label is the amount alone; from asks the page to put its own "from" before it.
export type SitePrice = { amountMinor: number; currency: string; label: string; from: boolean };
// before: the invitation and Social Feed bought apart. saving: what is left off that. feedUpgrade: what an invitation pays to become "all four".
export type SiteBundle = { now: SitePrice; before: string | null; saving: string | null; feedUpgrade: string | null };
export type SitePrices = { products: Partial<Record<SiteProduct, SitePrice>>; bundle: SiteBundle | null };

type Amount = { amountMinor: number; currency: string };
// One price a plan is on sale at, with any running sale taken off. moduleKeys: what the plan gives right now.
export type SiteOffer = Amount & { product: SiteProduct | null; eventType: EventTypeConvention; moduleKeys: string[] };

// The pages say every product stays online for 12 months, so only that length's price stands next to it.
export const SITE_MONTHS = 12;

// €69 in English, 69€ in Greek, with decimals only when there are cents.
export function formatSiteAmount(amountMinor: number, currency: string, locale: Locale): string {
    const amount = amountMinor / 100;
    const digits = Number.isInteger(amount) ? 0 : 2;
    const decimals = { minimumFractionDigits: digits, maximumFractionDigits: digits };
    if (currency === 'EUR' && locale === 'el') return `${numberFormat(locale, decimals).format(amount)}€`;
    return numberFormat(locale, { style: 'currency', currency, ...decimals }).format(amount);
}

export function sitePrices(config: AppConfigResponseDto | null, locale: Locale): SitePrices {
    const offers = config ? siteOffers(config) : [];
    const products: SitePrices['products'] = {};
    for (const product of SITE_PRODUCTS) {
        const price = sitePrice(
            offers.filter((offer) => offer.product === product),
            locale,
        );
        if (price) products[product] = price;
    }
    return { products, bundle: products.ALL ? siteBundle(offers, products.ALL, locale) : null };
}

// Every 12-month price on sale, over the event types that are on.
export function siteOffers(config: AppConfigResponseDto): SiteOffer[] {
    const enabledTypes = new Set(config.eventTypes.filter((type) => type.isEnabled).map((type) => type.eventTypeKey));
    return publicAssignablePlans(config.planTiers, 'EVENT').flatMap((plan) => {
        const { eventTypeKey: eventType, priceCurrency: currency } = plan;
        // A feature switched off in admin is not something the plan can promise.
        const moduleKeys = enabledModuleKeys(plan.moduleKeys, config.modules);
        const product = planProduct({ product: plan.product, moduleKeys });
        if (!currency || !eventType || !enabledTypes.has(eventType)) return [];
        return liveInitialOptions(plan)
            .filter((option) => option.months === SITE_MONTHS)
            .map((option) => ({ product, eventType, moduleKeys, amountMinor: promotedOptionAmountMinor(option, plan), currency }));
    });
}

export function cheapest<T extends Amount>(offers: T[]): T | null {
    return offers.reduce<T | null>((lowest, offer) => (!lowest || offer.amountMinor < lowest.amountMinor ? offer : lowest), null);
}

// The lowest of several prices for one thing.
export function sitePrice(offers: Amount[], locale: Locale): SitePrice | null {
    const lowest = cheapest(offers);
    if (!lowest) return null;
    const { amountMinor, currency } = lowest;
    return {
        amountMinor,
        currency,
        label: formatSiteAmount(amountMinor, currency, locale),
        from: offers.some((offer) => offer.amountMinor !== amountMinor),
    };
}

// Every number comes from one event type, the one with the cheapest "all four", so the sums add up. When
// several share that price, one that sells both the invitation and Social Feed goes first.
function siteBundle(offers: SiteOffer[], now: SitePrice, locale: Locale): SiteBundle {
    const candidates = offers
        .filter((offer) => offer.product === 'ALL' && offer.amountMinor === now.amountMinor && offer.currency === now.currency)
        .map(({ eventType }) => {
            const amountOf = (product: SiteProduct) =>
                cheapest(offers.filter((offer) => offer.product === product && offer.eventType === eventType && offer.currency === now.currency))
                    ?.amountMinor ?? null;
            return { invitation: amountOf('INVITATION'), feed: amountOf('FEED') };
        });
    const { invitation, feed } = candidates.find((candidate) => candidate.invitation !== null && candidate.feed !== null) ?? candidates[0];

    const apart = invitation !== null && feed !== null ? invitation + feed : null;
    const upgrade = invitation !== null ? now.amountMinor - invitation : null;
    const saved = apart !== null && apart > now.amountMinor ? apart - now.amountMinor : null;
    return {
        now,
        before: saved !== null ? formatSiteAmount(now.amountMinor + saved, now.currency, locale) : null,
        saving: saved !== null ? formatSiteAmount(saved, now.currency, locale) : null,
        feedUpgrade: upgrade !== null && upgrade > 0 ? formatSiteAmount(upgrade, now.currency, locale) : null,
    };
}
