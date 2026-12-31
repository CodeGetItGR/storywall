import type { CoverageOptionResponseDto, PlanTierResponseDto } from '@/lib/api/types';
import { type GuestChip, guestChips } from '@/lib/createEventPlanChoice';
import { extrasOfPlan, invitationBase, invitationExtras, invitationVariants, type PricedExtraId, toggleExtra } from '@/lib/invitationExtras';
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

// base: the invitation alone, on the button that sells it with its extras.
export type WizardGroup = PlanGroup & { base: PlanTierResponseDto | null };

// The same for the create wizard, where the invitation with any of its extras is one product (lib/invitationExtras.ts).
export function wizardGroups(plans: PlanTierResponseDto[]): WizardGroup[] {
    const base = invitationBase(plans);
    const variants = base ? invitationVariants(plans).sort(bySortOrder) : [];
    const rest = planGroups(plans.filter((plan) => !variants.includes(plan)))
        // Another invitation made by hand goes by its own name, next to the one above it.
        .flatMap((group) =>
            base && group.product === 'INVITATION' ? group.plans.map((plan) => ({ id: `plan:${plan.code}`, product: null, plans: [plan] })) : [group],
        )
        .map((group) => ({ ...group, base: null }));
    if (!base) return rest;
    return [{ id: 'INVITATION', product: 'INVITATION', base, plans: [base, ...variants.filter((plan) => plan !== base)] }, ...rest];
}

type Bought = { plan: PlanTierResponseDto | undefined; option: CoverageOptionResponseDto | null };

// What is bought when this plan is asked for. An invitation with extras is always the plan its ticks come to, so what the
// step shows is what is paid: a mix that costs more than the full package is the full package.
export function boughtPlan(plans: PlanTierResponseDto[], plan: PlanTierResponseDto | undefined, option: CoverageOptionResponseDto | null): Bought {
    const variants = invitationVariants(plans);
    if (!plan || !option || !variants.includes(plan)) return { plan, option };
    return boughtWithExtras(variants, extrasOfPlan(variants, plan), option.months, plan) ?? { plan, option };
}

// The plan and its duration for the invitation with these extras. plans: its variants.
export function boughtWithExtras(
    plans: PlanTierResponseDto[],
    extras: readonly PricedExtraId[],
    months: number,
    keep: PlanTierResponseDto | undefined,
): { plan: PlanTierResponseDto; option: CoverageOptionResponseDto } | null {
    const view = invitationExtras(plans, extras, { months, keep });
    const option = view && liveInitialOptions(view.plan).find((entry) => entry.months === view.months);
    return option ? { plan: view.plan, option } : null;
}

// The lengths that change nothing but how long it stays online: everything ticked is sold for them, and Social Feed for as
// many guests. plans: the invitation's variants.
export function lengthsWithExtras(plans: PlanTierResponseDto[], extras: readonly PricedExtraId[], plan: PlanTierResponseDto): number[] {
    const own = new Set(liveInitialOptions(plan).map(({ months }) => months));
    const lengths = new Set(plans.flatMap((entry) => liveInitialOptions(entry).map(({ months }) => months)));
    return [...lengths]
        .filter((months) => {
            if (extras.includes(FULL_PACKAGE)) return own.has(months);
            const view = invitationExtras(plans, extras, { months });
            return view?.months === months && view.picked.length === extras.length;
        })
        .sort((left, right) => left - right);
}

// It brings every other extra.
export const FULL_PACKAGE: PricedExtraId = 'socialFeed';

// What is ticked after a tap. before: what was ticked before Social Feed, which comes back when it is unticked, unless that
// costs more than Social Feed and so would tick it again.
export function extrasAfterTap(
    plans: PlanTierResponseDto[],
    picked: readonly PricedExtraId[],
    id: PricedExtraId,
    before: readonly PricedExtraId[],
    months: number,
): PricedExtraId[] {
    if (id !== FULL_PACKAGE || !picked.includes(id)) return toggleExtra(picked, id);
    const next = invitationExtras(plans, before, { months });
    return next && !extrasOfPlan(plans, next.plan).includes(FULL_PACKAGE) ? next.picked : [];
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

// The products that are the invitation with an extra or two.
const MIXES: Partial<Record<SiteProduct, readonly PricedExtraId[]>> = {
    INVITATION_QR: ['qr'],
    INVITATION_BOOK: ['wishbook'],
    INVITATION_QR_BOOK: ['qr', 'wishbook'],
};

// The plan the step shows: the one asked for, else the first of the product asked for, else today's default. An invitation
// with extras that isn't sold any more is the invitation with those that are.
export function resolveCreateEventPlan(
    plans: PlanTierResponseDto[],
    asked: { planCode: string; product: SiteProduct | null },
): PlanTierResponseDto | undefined {
    const plan = plans.find((entry) => entry.code === asked.planCode);
    if (plan) return plan;
    const ofProduct = asked.product ? planGroups(plans).find((group) => group.product === asked.product) : undefined;
    const mix = asked.product ? MIXES[asked.product] : undefined;
    return ofProduct?.plans[0] ?? (mix && invitationExtras(plans, mix)?.plan) ?? defaultSelectedPlan(plans, null);
}

// The plan a tap on another product picks: the one for as many guests, else that product's first.
export function planAfterGroup(group: PlanGroup, current: PlanTierResponseDto | undefined): PlanTierResponseDto | undefined {
    const guests = current?.maxMembers ?? null;
    return (guests !== null ? group.plans.find((plan) => plan.maxMembers === guests) : undefined) ?? group.plans[0];
}
