import type { useTranslations } from 'next-intl';

import type { PlanTierResponseDto } from '@/lib/api/types';
import { parseSiteProduct, type SiteProduct } from '@/lib/site/products';

// The messages a name is built from (PlanNames).
export type PlanNameCopy = { product: (product: SiteProduct) => string; sized: (product: string, count: number) => string };

// t: the translations of PlanNames.
export function planNameCopy(t: ReturnType<typeof useTranslations<'PlanNames'>>): PlanNameCopy {
    return { product: (product) => t(`products.${product}`), sized: (product, count) => t('sized', { product, count }) };
}

type NamedPlan = Pick<PlanTierResponseDto, 'name' | 'maxMembers' | 'product'>;

// Only these are sold in sizes; the others take no guests.
const SIZED_PRODUCTS: readonly SiteProduct[] = ['FEED', 'ALL'];

// A plan's name on every screen: a plan from a price table is named by its product and guests, in the reader's
// language, and a plan made by hand keeps the name typed for it.
export function planDisplayName(plan: NamedPlan, copy: PlanNameCopy): string {
    const product = parseSiteProduct(plan.product);
    if (!product) return plan.name;
    const name = copy.product(product);
    return plan.maxMembers !== null && SIZED_PRODUCTS.includes(product) ? copy.sized(name, plan.maxMembers) : name;
}

// The same name without the guests, where they are shown beside it.
export function planShortName(plan: NamedPlan, copy: PlanNameCopy): string {
    return planDisplayName({ ...plan, maxMembers: null }, copy);
}

// Several plans in one sentence ("Available on …"): sizes left out and nothing named twice.
export function planNameList(plans: NamedPlan[], copy: PlanNameCopy): string {
    return [...new Set(plans.map((plan) => planShortName(plan, copy)))].join(', ');
}
