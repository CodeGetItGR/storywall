import type { EventTypeConvention, PlanTierResponseDto } from '@/lib/api/types';
import { CREATE_EVENT_FEATURE_KEYS, type CreateEventFeatureKey, featurePriority, isCreateEventFeatureKey } from '@/lib/createEventFeatures';
import { joinLine } from '@/lib/createEventWizardReview';
import { isLitePlan } from '@/lib/planTiers';
import { parseSiteProduct } from '@/lib/site/products';
import { bySortOrder } from '@/lib/sortOrder';

const HIGHLIGHT_COUNT = 3;

export type GuestChip = { planCode: string; kind: 'upTo' | 'moreThan'; count: number };

// Whether the plan step asks how many guests: not while a lite plan is picked, since it takes none.
export function asksGuestCount(selectedPlan: Pick<PlanTierResponseDto, 'requirements'> | null | undefined): boolean {
    return !selectedPlan || !isLitePlan(selectedPlan);
}

// One chip per full plan, in sortOrder (spec 5.3): "Up to {maxMembers}", the largest "More than
// {previous maxMembers}". A plan with no guest limit gets none; one plan alone needs no chips. A lite
// plan takes no guests, so it never gets a chip.
export function guestChips(fullPlans: PlanTierResponseDto[]): GuestChip[] {
    const sorted = fullPlans.filter((plan) => !isLitePlan(plan)).sort(bySortOrder);
    if (sorted.length < 2) return [];

    return sorted.flatMap((plan, index): GuestChip[] => {
        if (index === sorted.length - 1) {
            const previousMax = sorted[index - 1].maxMembers;
            return previousMax === null ? [] : [{ planCode: plan.code, kind: 'moreThan', count: previousMax }];
        }
        return plan.maxMembers === null ? [] : [{ planCode: plan.code, kind: 'upTo', count: plan.maxMembers }];
    });
}

// The plan card's line under the name: "Up to 300 guests · 25 GB", or "25 GB" for a lite plan.
export function planCardSummary(plan: Pick<PlanTierResponseDto, 'requirements'>, audience: string | null, storage: string): string {
    return joinLine(isLitePlan(plan) ? [storage] : [audience, storage]);
}

// A plan's feature modules in the type's order, then any others the wizard has icons for.
function orderedFeatures(moduleKeys: string[], eventType: EventTypeConvention): CreateEventFeatureKey[] {
    const priority = featurePriority(eventType);
    const order = [...priority, ...CREATE_EVENT_FEATURE_KEYS.filter((key) => !priority.includes(key))];
    return order.filter((key) => moduleKeys.includes(key) && isCreateEventFeatureKey(key));
}

// The plan a product's other plans build on: the one before it. A price table's sizes differ in guests and storage
// alone, so each of them is described by itself.
export function planBefore(productPlans: PlanTierResponseDto[], code: string): PlanTierResponseDto | undefined {
    const index = productPlans.findIndex((plan) => plan.code === code);
    return index > 0 && !parseSiteProduct(productPlans[index].product) ? productPlans[index - 1] : undefined;
}

// A tile on the plan card: a feature, or the invitation, which the type step's features leave out.
export type PlanTileKey = CreateEventFeatureKey | 'save_my_date';

function addedFeatures(
    plan: PlanTierResponseDto,
    previous: PlanTierResponseDto | undefined,
    eventType: EventTypeConvention,
): CreateEventFeatureKey[] {
    const own = orderedFeatures(plan.moduleKeys, eventType);
    return previous ? own.filter((key) => !previous.moduleKeys.includes(key)) : own;
}

// The plan card's tiles: up to three modules this plan adds over the previous one, or the first
// plan's own top three. The invitation leads.
export function planHighlights(plan: PlanTierResponseDto, previous: PlanTierResponseDto | undefined, eventType: EventTypeConvention): PlanTileKey[] {
    const addsInvitation = plan.moduleKeys.includes('save_my_date') && !previous?.moduleKeys.includes('save_my_date');
    const features = addedFeatures(plan, previous, eventType);
    return (addsInvitation ? (['save_my_date', ...features] as const) : features).slice(0, HIGHLIGHT_COUNT);
}

export type CompareLine =
    { kind: 'own'; keys: CreateEventFeatureKey[]; more: boolean } | { kind: 'plus'; keys: CreateEventFeatureKey[] } | { kind: 'same' };

// A compare-sheet row's feature line (copy rows 37-39).
export function compareLine(plan: PlanTierResponseDto, previous: PlanTierResponseDto | undefined, eventType: EventTypeConvention): CompareLine {
    const added = addedFeatures(plan, previous, eventType);
    if (!previous) return { kind: 'own', keys: added.slice(0, HIGHLIGHT_COUNT), more: added.length > HIGHLIGHT_COUNT };
    if (added.length === 0) return { kind: 'same' };
    return { kind: 'plus', keys: added.slice(0, HIGHLIGHT_COUNT) };
}

// Ends in a question mark: "?", the Greek one ";" (U+037E) or a plain ";" typed in its place.
const QUESTION_END = /[?;;]$/;

// Feature names as one list, "Gallery, Posts". A name that ends in a question mark takes no comma
// after it: "Boy or girl? Collection", not "Boy or girl?, Collection".
export function joinFeatureNames(names: string[]): string {
    return names.reduce((text, name, index) => {
        if (index === 0) return name;
        return `${text}${QUESTION_END.test(names[index - 1].trim()) ? ' ' : ', '}${name}`;
    }, '');
}
