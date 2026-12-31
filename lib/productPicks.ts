import type { CoverageOptionResponseDto, PlanTierResponseDto } from '@/lib/api/types';
import { getOptionPriceDetails, liveInitialOptions } from '@/lib/planTiers';
import {
    guestStops,
    isIncluded,
    productOf,
    productParts,
    SINGLE_PRODUCTS,
    type SingleProduct,
    soldFor,
    type SoldProduct,
} from '@/lib/site/combinations';
import { parseSiteProduct, planProduct, type SiteProduct } from '@/lib/site/products';

// Picking products one by one: each has a price of its own, and what is bought together is a plan with a price of its
// own. The create screen and the invitation's editor both read their prices here.

// The price tables sell everything for this long.
const MONTHS = 12;

export type SoldPlan = SoldProduct & { plan: PlanTierResponseDto; option: CoverageOptionResponseDto };

function soldPlan(plan: PlanTierResponseDto): SoldPlan | null {
    const product = parseSiteProduct(plan.product);
    const [option, ...others] = liveInitialOptions(plan);
    if (!product || option?.months !== MONTHS || others.length > 0) return null;
    const price = getOptionPriceDetails(plan, option);
    return price && { product, guests: plan.maxMembers, amountMinor: price.amountMinor, currency: price.currency, plan, option };
}

// Every group there is of these, each one alone too.
function groupsOf<Item>(items: readonly Item[]): Item[][] {
    return items.reduce<Item[][]>((groups, item) => [...groups, ...groups.map((group) => [...group, item])], [[]]).slice(1);
}

// One event type's plans, when all of them come from its price table and whatever is picked can be bought. Null while an
// older plan is on sale beside them: that screen lists the plans instead.
export function priceTablePlans(plans: readonly PlanTierResponseDto[]): SoldPlan[] | null {
    const sold = plans.flatMap((plan) => soldPlan(plan) ?? []);
    if (sold.length === 0 || sold.length < plans.length) return null;
    const alone = SINGLE_PRODUCTS.filter((product) => soldFor(sold, product, null));
    const sizes = guestStops(sold, 'FEED').join();
    const canBuy = (picked: SingleProduct[]) => {
        const product = productOf(picked);
        return product !== null && soldFor(sold, product, null) !== null && (product !== 'ALL' || guestStops(sold, product).join() === sizes);
    };
    const canReach = ({ product }: SoldPlan) => productParts(product).every((part) => alone.includes(part));
    return groupsOf(alone).every(canBuy) && sold.every(canReach) ? sold : null;
}

export type ProductPick = {
    product: SingleProduct;
    // included: it comes with another picked one.
    state: 'offered' | 'picked' | 'included';
    // What it costs alone.
    amountMinor: number;
    currency: string;
    // The price is the lowest one: how many guests isn't picked.
    from: boolean;
};

// The products of the event type, each with its own price.
export function productPicks(sold: readonly SoldProduct[], picked: readonly SingleProduct[], guests: number | null): ProductPick[] {
    return SINGLE_PRODUCTS.flatMap((product): ProductPick[] => {
        const isPicked = picked.includes(product);
        const size = isPicked ? guests : null;
        const alone = soldFor(sold, product, size);
        if (!alone) return [];
        const state = isIncluded(product, picked) ? 'included' : isPicked ? 'picked' : 'offered';
        const from = size === null && guestStops(sold, product).length > 1;
        return [{ product, state, amountMinor: alone.amountMinor, currency: alone.currency, from }];
    });
}

// What is picked after a tap. before: what was picked when Social Feed was added, which brings QR photos and the guest
// book: they are back when it is taken out. The last one can't be taken out.
export function picksAfterTap(picked: readonly SingleProduct[], product: SingleProduct, before: readonly SingleProduct[]): SingleProduct[] {
    if (isIncluded(product, picked)) return [...picked];
    const next = picked.includes(product)
        ? [...picked.filter((entry) => entry !== product), ...before.filter((entry) => isIncluded(entry, [product]))]
        : [...picked, product];
    const kept = SINGLE_PRODUCTS.filter((entry) => next.includes(entry) && !isIncluded(entry, next));
    return kept.length > 0 ? kept : [...picked];
}

// What an event type sells of the product asked for, and what it doesn't.
export function soldPart(
    plans: readonly PlanTierResponseDto[],
    asked: SiteProduct | null,
): { product: SiteProduct | null; missing: readonly SingleProduct[] } {
    const products = plans.map(planProduct);
    if (!asked || plans.length === 0 || products.includes(asked)) return { product: asked, missing: [] };
    const parts = productParts(asked);
    const missing = parts.filter((part) => !products.includes(part));
    return { product: missing.length > 0 ? productOf(parts.filter((part) => products.includes(part))) : asked, missing };
}
