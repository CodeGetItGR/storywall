import type { PlanTierResponseDto } from '@/lib/api/types';

export const SITE_PRODUCTS = [
    'INVITATION',
    'FEED',
    'QR',
    'WISHBOOK',
    'QR_WISHBOOK',
    'INVITATION_QR',
    'INVITATION_BOOK',
    'INVITATION_QR_BOOK',
    'ALL',
] as const;
export type SiteProduct = (typeof SITE_PRODUCTS)[number];

// A product as a link or the server writes it, in upper or lower case. Anything else is null.
export function parseSiteProduct(value: string | null | undefined): SiteProduct | null {
    const wanted = value?.trim().toUpperCase();
    return SITE_PRODUCTS.find((product) => product === wanted) ?? null;
}

// What a plan is sold as: the product the server names, else read from what it contains (a plan made by hand, or an
// older server).
export function planProduct(plan: Pick<PlanTierResponseDto, 'moduleKeys' | 'product'>): SiteProduct | null {
    const named = parseSiteProduct(plan.product);
    if (named) return named;
    const has = (key: string) => plan.moduleKeys.includes(key);
    if (has('posts')) return has('save_my_date') ? 'ALL' : 'FEED';
    if (has('save_my_date')) return 'INVITATION';
    if (has('gallery')) return has('wishbook') ? 'QR_WISHBOOK' : 'QR';
    return has('wishbook') ? 'WISHBOOK' : null;
}
