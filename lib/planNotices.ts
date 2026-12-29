import { visibilityOf } from '@/lib/adminVisibility';
import type { CoverageOptionResponseDto, ModuleKey, PlanTierResponseDto } from '@/lib/api/types';
import { configCount } from '@/lib/planModuleConfig';

// What the notices read of a plan, so the new plan form can ask about one that isn't saved yet.
export type NoticePlan = Pick<PlanTierResponseDto, 'id' | 'name' | 'eventTypeKey' | 'isPublic' | 'isAssignable' | 'priceCurrency' | 'moduleKeys'> & {
    initialOptions: Pick<CoverageOptionResponseDto, 'active' | 'priceAmountMinor'>[];
    extensionOptions: Pick<CoverageOptionResponseDto, 'active'>[];
};

type SavedPlan = Pick<PlanTierResponseDto, 'moduleKeys' | 'storageBytes' | 'maxMembers' | 'moduleConfigs' | 'paidEventCount'>;

export type LostUpgrade = { from: NoticePlan; to: NoticePlan; missing: ModuleKey[] };

export type PlanNoticeContext = {
    // Reads AdminPage.plans.
    t: (key: string, values?: Record<string, string | number>) => string;
    moduleName: (moduleKey: ModuleKey) => string;
    plans: NoticePlan[];
    enabledModuleKeys: ModuleKey[];
};

// The cheapest length on sale, null when there is none.
function fromPrice(plan: NoticePlan): number | null {
    const prices = plan.initialOptions.filter((option) => option.active).map((option) => option.priceAmountMinor);
    return prices.length > 0 ? Math.min(...prices) : null;
}

// The other plans on sale that this one can't upgrade to or from, because the dearer of the two lacks a module of the
// cheaper. Mirrors findUpgradeCandidates and keepsEveryModule in guestwall-be's PlanTierService.
export function lostUpgrades(plan: NoticePlan, plans: NoticePlan[], enabledModuleKeys: ModuleKey[]): LostUpgrade[] {
    return plans.flatMap((other) => {
        if (other.id === plan.id || other.eventTypeKey !== plan.eventTypeKey) return [];
        if (visibilityOf(plan) !== 'LIVE' || visibilityOf(other) !== 'LIVE') return [];
        if (!plan.priceCurrency || plan.priceCurrency.toUpperCase() !== other.priceCurrency?.toUpperCase()) return [];
        const price = fromPrice(plan);
        const otherPrice = fromPrice(other);
        if (price === null || otherPrice === null || price === otherPrice) return [];
        const [from, to] = price < otherPrice ? [plan, other] : [other, plan];
        const missing = from.moduleKeys.filter((key) => enabledModuleKeys.includes(key) && !to.moduleKeys.includes(key));
        return missing.length > 0 ? [{ from, to, missing }] : [];
    });
}

export function hasNoExtension(plan: Pick<NoticePlan, 'extensionOptions'>): boolean {
    return !plan.extensionOptions.some((option) => option.active);
}

// null is unlimited.
function isLowered(before: number | null, after: number | null): boolean {
    return after !== null && (before === null || after < before);
}

function lowersModuleCount(moduleKey: ModuleKey, before: SavedPlan, after: SavedPlan): boolean {
    const saved = before.moduleConfigs?.[moduleKey];
    const next = after.moduleConfigs?.[moduleKey];
    return Object.keys(next ?? {}).some((key) => isLowered(configCount(saved, key), configCount(next, key)));
}

// Whether a save takes something away from events that have paid. Admin plan answers carry no module settings, so
// those count only where the caller fills them in on both sides (the modules grid).
export function affectsPaidEvents(before: SavedPlan, after: SavedPlan): boolean {
    if (!before.paidEventCount) return false;
    return (
        before.moduleKeys.some((key) => !after.moduleKeys.includes(key) || lowersModuleCount(key, before, after)) ||
        isLowered(before.storageBytes, after.storageBytes) ||
        // Without Posts an event takes no guests, so the old number meant nothing.
        (before.moduleKeys.includes('posts') && isLowered(before.maxMembers, after.maxMembers))
    );
}

// The notices of a plan as it is.
export function planNoticeLines(plan: NoticePlan, { t, moduleName, plans, enabledModuleKeys }: PlanNoticeContext): string[] {
    // Account plans have no upgrades and no lengths.
    if (plan.eventTypeKey === null) return [];
    const lines = lostUpgrades(plan, plans, enabledModuleKeys).map(({ from, to, missing }) =>
        t('notices.lostUpgrade', { from: from.name, to: to.name, modules: missing.map(moduleName).join(', '), count: missing.length }),
    );
    if (hasNoExtension(plan)) lines.push(t('notices.noExtension'));
    return [...new Set(lines)];
}

// The notices of a plan as a save would leave it.
export function saveNoticeLines(before: SavedPlan, after: NoticePlan & SavedPlan, ctx: PlanNoticeContext): string[] {
    const lines = planNoticeLines(after, ctx);
    return affectsPaidEvents(before, after) ? [...lines, ctx.t('notices.paidEvents', { count: before.paidEventCount ?? 0 })] : lines;
}
