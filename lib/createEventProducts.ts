import type { PlanTierResponseDto } from '@/lib/api/types';
import { type GuestChip, guestChips } from '@/lib/createEventPlanChoice';
import { defaultSelectedPlan, getOptionPriceDetails, isLitePlan, liveInitialOptions } from '@/lib/planTiers';
import { planProduct, SITE_PRODUCTS, type SiteProduct } from '@/lib/site/products';
import { bySortOrder } from '@/lib/sortOrder';

// What one button of the create screen's plan step sells: a product in all its sizes, or a plan of no product alone.
export type PlanGroup = { id: string; product: SiteProduct | null; plans: PlanTierResponseDto[] };

// The products an event type sells, always in the same order, then the plans of no product.
export function planGroups(plans: PlanTierResponseDto[]): PlanGroup[] {
    const sorted = [...plans].sort(bySortOrder);
    const products = SITE_PRODUCTS.map((product) => ({ id: product, product, plans: sorted.filter((plan) => planProduct(plan) === product) }));
    const others = sorted.filter((plan) => !planProduct(plan)).map((plan) => ({ id: `plan:${plan.code}`, product: null, plans: [plan] }));
    return [...products.filter((group) => group.plans.length > 0), ...others];
}

export function groupOfPlan<Group extends PlanGroup>(groups: Group[], planCode: string): Group | undefined {
    return groups.find((group) => group.plans.some((plan) => plan.code === planCode));
}

// How a product's plans are told apart: by guests while each takes more than the one before, else by their names,
// so no plan is out of reach. Plans that take no guests are never told apart by them.
export type GroupSizes = { kind: 'none' } | { kind: 'guests'; chips: GuestChip[] } | { kind: 'names'; plans: PlanTierResponseDto[] };

export function groupSizes(group: PlanGroup): GroupSizes {
    if (group.plans.length < 2) return { kind: 'none' };
    const limits = group.plans.map((plan) => plan.maxMembers ?? Infinity);
    const rising = limits.every((limit, index) => index === 0 || limit > limits[index - 1]);
    return rising && !group.plans.some(isLitePlan) ? { kind: 'guests', chips: guestChips(group.plans) } : { kind: 'names', plans: group.plans };
}

// The lowest price a product is on sale at right now; `from` when it has more than one.
export function groupPrice(group: Pick<PlanGroup, 'plans'>): { amountMinor: number; currency: string; from: boolean } | null {
    const prices = group.plans.flatMap((plan) => liveInitialOptions(plan).flatMap((option) => getOptionPriceDetails(plan, option) ?? []));
    if (prices.length === 0) return null;
    const lowest = prices.reduce((cheapest, price) => (price.amountMinor < cheapest.amountMinor ? price : cheapest));
    return {
        amountMinor: lowest.amountMinor,
        currency: lowest.currency,
        from: prices.some((price) => price.amountMinor !== lowest.amountMinor),
    };
}

// The plan the step shows: the one asked for, else the first of the product asked for, else today's default.
export function resolveCreateEventPlan(
    plans: PlanTierResponseDto[],
    asked: { planCode: string; product: SiteProduct | null },
): PlanTierResponseDto | undefined {
    const plan = plans.find((entry) => entry.code === asked.planCode);
    if (plan) return plan;
    const ofProduct = asked.product ? planGroups(plans).find((group) => group.product === asked.product) : undefined;
    return ofProduct?.plans[0] ?? defaultSelectedPlan(plans, null);
}

// The plan a tap on another product picks: the one for as many guests, else that product's first.
export function planAfterGroup(group: PlanGroup, current: PlanTierResponseDto | undefined): PlanTierResponseDto | undefined {
    const guests = current?.maxMembers ?? null;
    return (guests !== null ? group.plans.find((plan) => plan.maxMembers === guests) : undefined) ?? group.plans[0];
}
