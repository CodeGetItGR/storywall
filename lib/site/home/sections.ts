import type { Locale } from '@/i18n/config';
import { getVendorPagePath, VENDOR_PAGE_TYPES, type VendorPageType } from '@/i18n/publicLocale';
import { siteProductLinks } from '@/lib/site/links';
import type { SitePrice, SitePrices } from '@/lib/site/prices';
import type { SiteProduct } from '@/lib/site/products';

// The four products as the home page names them, and the plan each one is sold as.
const HOME_PRODUCTS = [
    { key: 'invitation', product: 'INVITATION' },
    { key: 'socialFeed', product: 'FEED' },
    { key: 'qr', product: 'QR' },
    { key: 'wishbook', product: 'WISHBOOK' },
] as const satisfies readonly { key: string; product: SiteProduct }[];

export type HomeProductKey = (typeof HOME_PRODUCTS)[number]['key'];

export function homeProducts({ products }: SitePrices): { key: HomeProductKey; price: SitePrice | null }[] {
    return HOME_PRODUCTS.map(({ key, product }) => ({ key, price: products[product] ?? null }));
}

// null: the product's page isn't live, so nothing links to it.
export function productPageHref(product: HomeProductKey, locale: Locale): string | null {
    return siteProductLinks(locale).find(({ key }) => key === product)?.href ?? null;
}

// Whether the page offers all four together: only while that plan has a price (owner, 2026-12-30).
export function showsBundle(prices: SitePrices): boolean {
    return prices.bundle !== null;
}

export function homeProfessions(locale: Locale): { type: VendorPageType; href: string }[] {
    return VENDOR_PAGE_TYPES.map((type) => ({ type, href: getVendorPagePath(type, locale) }));
}
