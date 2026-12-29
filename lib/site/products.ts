import type { PlanTierResponseDto } from '@/lib/api/types';

export const SITE_PRODUCTS = ['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'QR_WISHBOOK', 'ALL'] as const;
export type SiteProduct = (typeof SITE_PRODUCTS)[number];

// What a plan is sold as, read from what it contains, so admin has nothing new to fill in.
export function planProduct(plan: Pick<PlanTierResponseDto, 'moduleKeys'>): SiteProduct | null {
    const has = (key: string) => plan.moduleKeys.includes(key);
    if (has('posts')) return has('save_my_date') ? 'ALL' : 'FEED';
    if (has('save_my_date')) return 'INVITATION';
    if (has('gallery')) return has('wishbook') ? 'QR_WISHBOOK' : 'QR';
    return has('wishbook') ? 'WISHBOOK' : null;
}
