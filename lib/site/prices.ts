import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto, EventTypeConvention } from '@/lib/api/types';
import { promotedOptionAmountMinor } from '@/lib/billing';
import { numberFormat } from '@/lib/format';
import { mediaAbout, type MediaFits } from '@/lib/planComparison';
import { enabledModuleKeys } from '@/lib/planModules';
import { liveInitialOptions, publicAssignablePlans } from '@/lib/planTiers';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';
import { pickedPrice, productParts, SINGLE_PRODUCTS, type SingleProduct, type SoldProduct } from '@/lib/site/combinations';
import { parseSiteProduct, SITE_PRODUCTS, type SiteProduct } from '@/lib/site/products';
import { SHOWCASE_EVENT_TYPES } from '@/lib/site/showcase';

// label is the amount alone; from asks the page to put its own "from" before it.
export type SitePrice = { amountMinor: number; currency: string; label: string; from: boolean };
// before: the invitation and Social Feed bought apart. saving: what is left off that.
export type SiteBundle = { now: SitePrice; before: string | null; saving: string | null };
// What each one adds to an invitation's price.
export type SiteAddons = Record<'FEED' | 'QR' | 'WISHBOOK', SitePrice | null>;
export type SitePrices = {
    products: Partial<Record<SiteProduct, SitePrice>>;
    bundle: SiteBundle | null;
    addons: SiteAddons;
    // About how many photos and videos the QR album holds.
    photoSpace: { photos: string; videos: string } | null;
};

type Amount = { amountMinor: number; currency: string };
// One price a plan is on sale at, with any running sale taken off. moduleKeys: what the plan gives right now.
export type SiteOffer = SoldProduct & { eventType: EventTypeConvention; moduleKeys: string[]; storageBytes: number | null };
// Everything one event type sells. All the browser gets of the plans.
export type SiteTypeSale = { eventType: EventTypeConvention; sold: SoldProduct[]; photoSpace: MediaFits | null };

// The pages say every product stays online for 12 months, so only that length's price stands next to it.
export const SITE_MONTHS = 12;

export const NO_SITE_PRICES: SitePrices = {
    products: {},
    bundle: null,
    addons: { FEED: null, QR: null, WISHBOOK: null },
    photoSpace: null,
};

// The feature each product is. A plan without it can't be sold as that product.
const PRODUCT_MODULE: Record<SingleProduct, string> = {
    INVITATION: SAVE_MY_DATE_MODULE_KEY,
    FEED: 'posts',
    QR: 'gallery',
    WISHBOOK: 'wishbook',
};

// €69 in English, 69€ in Greek, with decimals only when there are cents.
export function formatSiteAmount(amountMinor: number, currency: string, locale: Locale): string {
    const amount = amountMinor / 100;
    const digits = Number.isInteger(amount) ? 0 : 2;
    const decimals = { minimumFractionDigits: digits, maximumFractionDigits: digits };
    if (currency === 'EUR' && locale === 'el') return `${numberFormat(locale, decimals).format(amount)}€`;
    return numberFormat(locale, { style: 'currency', currency, ...decimals }).format(amount);
}

// Every 12-month price on sale, over the event types that are on. Only the plans a price table made: the server names
// what those are sold as, and an older plan made by hand has no such name.
export function siteOffers(config: AppConfigResponseDto): SiteOffer[] {
    const enabledTypes = new Set(config.eventTypes.filter((type) => type.isEnabled).map((type) => type.eventTypeKey));
    return publicAssignablePlans(config.planTiers, 'EVENT').flatMap((plan) => {
        const { eventTypeKey: eventType, maxMembers: guests, priceCurrency: currency, storageBytes } = plan;
        const product = parseSiteProduct(plan.product);
        // A feature switched off in admin is not something the plan can promise.
        const moduleKeys = enabledModuleKeys(plan.moduleKeys, config.modules);
        if (!product || !currency || !eventType || !enabledTypes.has(eventType)) return [];
        if (!productParts(product).every((part) => moduleKeys.includes(PRODUCT_MODULE[part]))) return [];
        return liveInitialOptions(plan)
            .filter((option) => option.months === SITE_MONTHS)
            .map((option) => ({
                product,
                guests,
                amountMinor: promotedOptionAmountMinor(option, plan),
                currency,
                eventType,
                moduleKeys,
                storageBytes,
            }));
    });
}

// The event types on sale, in the site's order. One that sells only packages of two or three has no card to show.
export function siteSales(config: AppConfigResponseDto | null): SiteTypeSale[] {
    const offers = config ? siteOffers(config) : [];
    return SHOWCASE_EVENT_TYPES.flatMap((eventType) => {
        const ofType = offers.filter((offer) => offer.eventType === eventType);
        if (!ofType.some(({ product }) => product === 'ALL' || SINGLE_PRODUCTS.some((single) => single === product))) return [];
        const storageBytes = ofType.find(({ product }) => product === 'QR')?.storageBytes ?? null;
        return [
            {
                eventType,
                sold: ofType.map(({ product, guests, amountMinor, currency }) => ({ product, guests, amountMinor, currency })),
                photoSpace: config?.media ? mediaAbout(storageBytes, config.media) : null,
            },
        ];
    });
}

// What the pages show for one event type.
export function sitePrices(sale: SiteTypeSale | null, locale: Locale): SitePrices {
    if (!sale) return NO_SITE_PRICES;
    const { photoSpace, sold } = sale;
    const products: SitePrices['products'] = {};
    for (const product of SITE_PRODUCTS) {
        const price = sitePrice(
            sold.filter((offer) => offer.product === product),
            locale,
        );
        if (price) products[product] = price;
    }
    const count = numberFormat(locale);
    return {
        products,
        bundle: siteBundle(sold, locale),
        addons: {
            FEED: addonPrice(sold, 'FEED', locale),
            QR: addonPrice(sold, 'QR', locale),
            WISHBOOK: addonPrice(sold, 'WISHBOOK', locale),
        },
        photoSpace: photoSpace && { photos: count.format(photoSpace.photos), videos: count.format(photoSpace.videos) },
    };
}

function cheapest<T extends Amount>(offers: readonly T[]): T | null {
    return offers.reduce<T | null>((lowest, offer) => (!lowest || offer.amountMinor < lowest.amountMinor ? offer : lowest), null);
}

// The lowest of several prices for one thing.
export function sitePrice(offers: readonly Amount[], locale: Locale): SitePrice | null {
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

// All four together at their lowest price, next to the two bought apart for the same number of guests.
function siteBundle(sold: readonly SoldProduct[], locale: Locale): SiteBundle | null {
    const all = sold.filter(({ product }) => product === 'ALL');
    const now = sitePrice(all, locale);
    const lowest = cheapest(all);
    if (!now || !lowest) return null;
    const discount = pickedPrice(sold, productParts('ALL'), lowest.guests)?.discountMinor ?? 0;
    return {
        now,
        before: discount > 0 ? formatSiteAmount(now.amountMinor + discount, now.currency, locale) : null,
        saving: discount > 0 ? formatSiteAmount(discount, now.currency, locale) : null,
    };
}

// The two sold together, less the invitation alone. "From" when it depends on the number of guests.
function addonPrice(sold: readonly SoldProduct[], addon: keyof SiteAddons, locale: Locale): SitePrice | null {
    const alone = pickedPrice(sold, ['INVITATION'], null)?.sold;
    const product = pickedPrice(sold, ['INVITATION', addon], null)?.sold.product;
    if (!alone || !product) return null;
    const added = sold
        .filter((offer) => offer.product === product && offer.currency === alone.currency)
        .map(({ amountMinor, currency }) => ({ amountMinor: amountMinor - alone.amountMinor, currency }));
    return sitePrice(
        added.filter(({ amountMinor }) => amountMinor > 0),
        locale,
    );
}
