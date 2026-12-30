import type { Locale } from '@/i18n/config';
import type {
    AppMediaConfigDto,
    CoverageOptionResponseDto,
    EventTypeConvention,
    LocalizedText,
    PlanTierResponseDto,
    PlatformModuleResponseDto,
} from '@/lib/api/types';
import { promotedOptionAmountMinor } from '@/lib/billing';
import { formatBytes, numberFormat } from '@/lib/format';
import { activeRoles, type MemberRoleCatalog } from '@/lib/memberRoles';
import { mediaEstimate } from '@/lib/planComparison';
import { configCount, type ConfigObject } from '@/lib/planModuleConfig';
import { enabledModuleKeys } from '@/lib/planModules';
import { isLitePlan, liveInitialOptions, shortestInitialOption } from '@/lib/planTiers';

// The search param that picks the event type the landing pricing shows, as an event type slug
// (see lib/eventTypeSlug.ts), so a link can open on it.
export const LANDING_EVENT_PARAM = 'event';

// The current URL with LANDING_EVENT_PARAM set to slug, keeping the other params and the hash.
export function landingEventHref(href: string, slug: string): string {
    const url = new URL(href);
    url.searchParams.set(LANDING_EVENT_PARAM, slug);
    return `${url.pathname}${url.search}${url.hash}`;
}

// One length a plan is sold at, with its price already formatted for the card.
// listPrice is the price before the plan's promotion, set only while one
// lowers this duration, for the card to show struck through beside it.
export type LandingPlanDuration = {
    id: string;
    months: number;
    price: string;
    listPrice: string | null;
};

export type LandingPlan = {
    code: string;
    // Null on a plan without posts: it takes no guests.
    audience: string | null;
    features: string[];
    includedFeatures?: string[];
    name: string;
    photos: string;
    storage: string;
    videos: string;
    // In display order. The card shows the price of the one picked, and starts
    // on defaultDurationId (the shortest).
    durations: LandingPlanDuration[];
    defaultDurationId: string;
};

// The card's line under its name: guests and storage, or the storage alone.
export function planLimitsLine(plan: Pick<LandingPlan, 'audience' | 'storage'>): string {
    return plan.audience ? `${plan.audience} · ${plan.storage}` : plan.storage;
}

export interface LandingPlanCopy {
    coHosts: (max: number | null) => string;
    everythingIn: (planName: string) => string;
    guestsUnlimited: string;
    guestsUpTo: (count: number) => string;
    mediaUnlimited: string;
    // examples: the first few role names, for the line to show what a role is.
    memberRoles: (count: number, custom: boolean, examples: LocalizedText[]) => string;
    memberRolesCustomOnly: string;
    // A module line with a plan detail after it ("Gallery · QR upload"). The
    // label stays standalone so a renamed module never sits inside a sentence.
    moduleWithDetail: (label: string, detail: string) => string;
    // The plan's name for the reader (lib/planNames.ts).
    planName: (plan: PlanTierResponseDto) => string;
    qrUpload: string;
    // Detail only, joined to the module label by moduleWithDetail.
    scheduleSessions: (max: number | null) => string;
    storageUnlimited: string;
}

// One duration's price after the plan's promotion (its promo price, else the
// plan's percent).
export function formatLandingOptionPrice(plan: PlanTierResponseDto, option: CoverageOptionResponseDto, locale: Locale): string | null {
    if (!plan.priceCurrency) return null;
    return formatLandingAmount(promotedOptionAmountMinor(option, plan), plan.priceCurrency, locale);
}

// The duration's price before the promotion, or null when no promotion lowers it.
export function formatLandingListPrice(plan: PlanTierResponseDto, option: CoverageOptionResponseDto, locale: Locale): string | null {
    if (!plan.priceCurrency || promotedOptionAmountMinor(option, plan) >= option.priceAmountMinor) return null;
    return formatLandingAmount(option.priceAmountMinor, plan.priceCurrency, locale);
}

// Mirrors the landing page's existing static style exactly: a suffixed symbol
// with no spacing, and decimals only when there are cents ("79€", "39,50€"), not
// Intl.NumberFormat's default currency rendering (which would print "€79.00"
// or add locale-specific spacing/decimals and change the visual design). Always
// the page's locale, never the browser's: the server has to render the same text.
export function formatLandingAmount(amountMinor: number, currency: string, locale: Locale): string {
    const amount = amountMinor / 100;
    if (currency !== 'EUR') return numberFormat(locale, { style: 'currency', currency }).format(amount);
    if (Number.isInteger(amount)) return `${amount}€`;

    return `${numberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}€`;
}

// The duration a card shows: the one picked, else the plan's default.
export function pickedLandingDuration(plan: LandingPlan, durationId: string | null | undefined): LandingPlanDuration {
    return (
        plan.durations.find((duration) => duration.id === durationId) ??
        plan.durations.find((duration) => duration.id === plan.defaultDurationId) ??
        plan.durations[0]
    );
}

// Approximate glyph widths (in em) of the plan card's name and serif price faces, and the name's size in cqi.
const CARD_NAME_EM_PER_CHAR = 0.76;
const CARD_NAME_CQI = 7;
const CARD_PRICE_EM_PER_CHAR = 0.48;
const CARD_PRICE_MAX_CQI = 16.5;
// Room left for the gap between name and price, in cqi.
const CARD_PRICE_GAP_CQI = 5;

// The price's font size on a plan card, in cqi: as large as the design allows, shrunk just enough that a
// long price still fits beside the plan's name instead of wrapping below it.
export function planCardPriceSize(name: string, price: string): number {
    const room = 100 - name.length * CARD_NAME_EM_PER_CHAR * CARD_NAME_CQI - CARD_PRICE_GAP_CQI;
    const fit = room / (price.length * CARD_PRICE_EM_PER_CHAR + 0.06);
    return Math.min(CARD_PRICE_MAX_CQI, Math.max(fit, 0));
}

function landingDurations(plan: PlanTierResponseDto, locale: Locale): LandingPlanDuration[] {
    return liveInitialOptions(plan).flatMap((option) => {
        const price = formatLandingOptionPrice(plan, option, locale);
        return price === null ? [] : [{ id: option.id, months: option.months, price, listPrice: formatLandingListPrice(plan, option, locale) }];
    });
}

// Whether a plan gets a card at all: true exactly when buildLandingPlan doesn't return null (some
// active initial option, priced in a currency). resolveLandingCategoryPlans filters through it, so
// the landing and the admin panel's warnings agree on what a tab shows.
export function isLandingPlanOnSale(plan: PlanTierResponseDto): boolean {
    return plan.priceCurrency !== null && liveInitialOptions(plan).length > 0 && shortestInitialOption(plan) !== null;
}

function sortedModuleKeys(moduleKeys: string[], modules: PlatformModuleResponseDto[]): string[] {
    const sortOrderByKey = new Map(modules.map((module_) => [module_.moduleKey, module_.sortOrder]));
    return enabledModuleKeys(moduleKeys, modules)
        .slice()
        .sort((left, right) => (sortOrderByKey.get(left) ?? 0) - (sortOrderByKey.get(right) ?? 0));
}

// A module's line on a plan card, as the plan's event type calls it.
export type ModuleCardLabel = (moduleKey: string, eventTypeKey: EventTypeConvention | null) => string;

// How many role names the member roles line shows.
const MEMBER_ROLE_EXAMPLES = 2;

// One module's line on a plan card, from that plan's own config for it. Null
// hides the module: a count cap of 0 means the plan allows none. Plans without
// moduleConfigs (null) fall back to the plain module name.
function moduleFeatureLabel(
    moduleKey: string,
    plan: PlanTierResponseDto,
    moduleName: ModuleCardLabel,
    copy: LandingPlanCopy,
    memberRoles: MemberRoleCatalog,
): string | null {
    const label = () => moduleName(moduleKey, plan.eventTypeKey);
    if (!plan.moduleConfigs) return label();

    const config: ConfigObject | undefined = plan.moduleConfigs[moduleKey];
    switch (moduleKey) {
        case 'schedule': {
            const max = configCount(config, 'maxSections');
            return max === 0 ? null : copy.moduleWithDetail(label(), copy.scheduleSessions(max));
        }
        case 'co_hosts': {
            const max = configCount(config, 'maxCoHosts');
            return max === 0 ? null : copy.coHosts(max);
        }
        case 'gallery':
            // Without posts guest upload is always on, whatever the plan's setting says.
            return config?.qrUploadEnabled === true || isLitePlan(plan) ? copy.moduleWithDetail(label(), copy.qrUpload) : label();
        case 'member_roles': {
            // Plans don't cap roles: the count is the event type's catalog, and
            // the plan only decides whether members may type their own.
            const roles = activeRoles(memberRoles, plan.eventTypeKey);
            const custom = config?.allowCustom === true;
            if (roles.length === 0) return custom ? copy.memberRolesCustomOnly : null;
            const examples = roles.slice(0, MEMBER_ROLE_EXAMPLES).map((role) => role.label);
            return copy.memberRoles(roles.length, custom, examples);
        }
        default:
            return label();
    }
}

// Builds one landing pricing card from a plan tier plus the card directly before it in the same
// row (see useLandingPricingPlans). A card rolls up "Everything in X" only when its plan has every
// module of X; then it lists the modules it adds or changes, and the rest go in includedFeatures. A
// plan that isn't a superset of the previous one lists its own modules in full. A card never lists
// a module its plan doesn't have. Returns null for a plan with no duration on sale — it can't be
// bought, so it doesn't belong on a pricing card or in the creation picker.
export function buildLandingPlan(
    plan: PlanTierResponseDto,
    previousPlan: PlanTierResponseDto | undefined,
    modules: PlatformModuleResponseDto[],
    media: AppMediaConfigDto,
    moduleName: ModuleCardLabel,
    copy: LandingPlanCopy,
    locale: Locale,
    memberRoles: MemberRoleCatalog = {},
): LandingPlan | null {
    const durations = landingDurations(plan, locale);
    const defaultDuration = shortestInitialOption(plan);
    // Keep in step with isLandingPlanOnSale.
    if (durations.length === 0 || !defaultDuration) return null;

    const estimate = mediaEstimate(plan.storageBytes, media);
    const ownKeys = sortedModuleKeys(plan.moduleKeys, modules);
    const rollsUp = previousPlan !== undefined && enabledModuleKeys(previousPlan.moduleKeys, modules).every((key) => ownKeys.includes(key));
    const labelFor = (moduleKey: string, tier: PlanTierResponseDto) => moduleFeatureLabel(moduleKey, tier, moduleName, copy, memberRoles);

    // A rolled-up card lists the modules it adds, plus inherited ones whose limit or setting
    // changed; unchanged inherited modules go in the rollup.
    const features: string[] = [];
    const includedFeatures: string[] = [];
    for (const moduleKey of ownKeys) {
        const label = labelFor(moduleKey, plan);
        if (label === null) continue;
        if (rollsUp && previousPlan.moduleKeys.includes(moduleKey) && labelFor(moduleKey, previousPlan) === label) includedFeatures.push(label);
        else features.push(label);
    }
    if (rollsUp) features.unshift(copy.everythingIn(copy.planName(previousPlan)));

    return {
        code: plan.code,
        audience: isLitePlan(plan) ? null : plan.maxMembers === null ? copy.guestsUnlimited : copy.guestsUpTo(plan.maxMembers),
        features,
        includedFeatures: includedFeatures.length > 0 ? includedFeatures : undefined,
        name: copy.planName(plan),
        photos: estimate?.images ?? copy.mediaUnlimited,
        storage: plan.storageBytes === null ? copy.storageUnlimited : formatBytes(plan.storageBytes),
        videos: estimate?.videos ?? copy.mediaUnlimited,
        durations,
        defaultDurationId: defaultDuration.id,
    };
}

// A plan with the card built for it.
export type LandingRowEntry = { config: PlanTierResponseDto; presentation: LandingPlan };

// One row of cards: each plan rolls up into the one before it in the row. A plan with nothing on sale gets no card.
export function buildLandingRow(
    plans: PlanTierResponseDto[],
    modules: PlatformModuleResponseDto[],
    media: AppMediaConfigDto,
    moduleName: ModuleCardLabel,
    copy: LandingPlanCopy,
    locale: Locale,
    memberRoles: MemberRoleCatalog = {},
): LandingRowEntry[] {
    return plans.flatMap((plan, index) => {
        const presentation = buildLandingPlan(plan, plans[index - 1], modules, media, moduleName, copy, locale, memberRoles);
        return presentation ? [{ config: plan, presentation }] : [];
    });
}
