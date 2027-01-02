import type { EventCapabilitiesDto, OrderSummaryDto, PlanTierResponseDto, UpgradeCoverageOptionDto, UpgradeOptionResponseDto } from '@/lib/api/types';
import { eventCapabilities } from '@/lib/eventCapabilities';
import { findPlanByCode, isLitePlan } from '@/lib/planTiers';
import { parseSiteProduct } from '@/lib/site/products';

// Whether a plan's limit leaves more room than the one reached. No limit is always more.
export function hasMoreThan(limit: number | null, reached: number): boolean {
    return limit === null || limit > reached;
}

// Whether a plan takes more guests than those reached. A plan that takes none has no guest limit, which isn't more room.
export function takesMoreGuests(plan: PlanTierResponseDto, reached: number): boolean {
    return !isLitePlan(plan) && hasMoreThan(plan.maxMembers, reached);
}

export type PlanUpgrade = { entry: UpgradeOptionResponseDto; plan: PlanTierResponseDto };

// The upgrade a "this is full" message suggests: the first the server offers whose plan helps. The next one in the
// list may be another product with no more room.
export function firstUpgradeWith(
    options: UpgradeOptionResponseDto[],
    plans: PlanTierResponseDto[],
    helps: (plan: PlanTierResponseDto) => boolean,
): PlanUpgrade | undefined {
    for (const entry of options) {
        const plan = findPlanByCode(plans, 'EVENT', entry.planTierCode);
        if (plan && helps(plan)) return { entry, plan };
    }
    return undefined;
}

// The upgrades as the screen lists them: the numbers of guests a price table sells one product for are one card, from the
// smallest, and every other plan is a card of its own.
export type UpgradeGroup<Target> = { id: string; sizes: Target[] };

export function upgradeGroups<Target extends { entry: Pick<UpgradeOptionResponseDto, 'planTierCode'>; plan: PlanTierResponseDto | null }>(
    targets: readonly Target[],
): UpgradeGroup<Target>[] {
    const groups = new Map<string, Target[]>();
    for (const target of targets) {
        const { plan, entry } = target;
        const product = plan && plan.maxMembers !== null && !isLitePlan(plan) ? parseSiteProduct(plan.product) : null;
        const id = product ?? entry.planTierCode;
        groups.set(id, [...(groups.get(id) ?? []), target]);
    }
    return [...groups].map(([id, sizes]) => ({
        id,
        sizes: sizes.toSorted((left, right) => (left.plan?.maxMembers ?? 0) - (right.plan?.maxMembers ?? 0)),
    }));
}

// A target plan's upgrade durations, shortest first.
export function upgradeDurations(entry: UpgradeOptionResponseDto): UpgradeCoverageOptionDto[] {
    return entry.options.toSorted((left, right) => left.months - right.months);
}

// The duration a row shows: the one picked, else the shortest (also when the
// pick is no longer offered).
export function pickedUpgradeDuration(entry: UpgradeOptionResponseDto, optionId: string | null | undefined): UpgradeCoverageOptionDto | null {
    const durations = upgradeDurations(entry);
    return durations.find((duration) => duration.coverageOptionId === optionId) ?? durations[0] ?? null;
}

// The duration a checkout link names. Unlike a row, a link to a duration that is
// no longer offered resolves to nothing, so the host never pays for a length or
// price they didn't pick. A link without one starts on the shortest.
export function linkedUpgradeDuration(entry: UpgradeOptionResponseDto, optionId: string | null | undefined): UpgradeCoverageOptionDto | null {
    if (!optionId) return upgradeDurations(entry)[0] ?? null;
    return entry.options.find((duration) => duration.coverageOptionId === optionId) ?? null;
}

// Whether the upgrade has to ask for a date and place first: the new plan needs them and the event has no date.
export function upgradeNeedsEventDetails(
    entry: Pick<UpgradeOptionResponseDto, 'requirements'> | null,
    event: Parameters<typeof eventCapabilities>[0],
): boolean {
    const capabilities: EventCapabilitiesDto | null = eventCapabilities(event);
    return Boolean(entry?.requirements.needsSchedule && capabilities && !capabilities.hasSchedule);
}

// How far back an upgrade's date can go: the day the event was paid for, else (provisioned by an admin) created.
export function upgradeEarliestStartAt(orders: readonly OrderSummaryDto[], createdAt: string): string {
    const activation = orders
        .filter((order) => order.kind === 'ACTIVATION' && order.status === 'PAID')
        .toSorted((left, right) => right.createdAt.localeCompare(left.createdAt))[0];
    return activation?.paidAt ?? createdAt;
}
