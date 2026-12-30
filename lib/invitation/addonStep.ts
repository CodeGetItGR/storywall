import type {
    CoverageOptionResponseDto,
    EventBillingResponseDto,
    EventDetailResponseDto,
    EventMemberResponseDto,
    EventModuleResponseDto,
    PaidServiceResponseDto,
    PlanTierResponseDto,
    PlatformModuleResponseDto,
    PriceBreakdown,
    WithdrawalResponseDto,
} from '@/lib/api/types';
import { isPrimaryHost } from '@/lib/eventLifecycle';
import { type FeatureAddonMode, featureAddonMode, type FeatureAddonOffer, featureAddonOffers } from '@/lib/featureAddons';
import { eventOwnPlan } from '@/lib/ownPlan';
import { getOptionPriceDetails } from '@/lib/planTiers';
import { withdrawalPurchaseBlocks } from '@/lib/priceBreakdown';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

const RSVP_MODULE_KEY = 'rsvp';

// Publish's add-on step (KAN-82): the invitation, which brings RSVP with it.
export type InvitationAddonStep = {
    mode: Exclude<FeatureAddonMode, null>;
    saveMyDate: FeatureAddonOffer;
    // An RSVP a draft opted into earlier. It comes off, so it isn't paid for twice.
    draftRsvp: PaidServiceResponseDto | null;
};

type AddonStepSources = {
    paidServices: PaidServiceResponseDto[];
    platformModules: PlatformModuleResponseDto[];
    planTiers: PlanTierResponseDto[];
    billing: Pick<EventBillingResponseDto, 'eventStatus' | 'planTierCode' | 'plan' | 'addons' | 'orders'>;
    eventModules: EventModuleResponseDto[];
};

/**
 * The step for this event, or null when its plan sells no Save my date add-on (or the event already
 * has the invitation).
 */
export function invitationAddonStep(sources: AddonStepSources): InvitationAddonStep | null {
    const mode = featureAddonMode(sources.billing.eventStatus);
    if (!mode) return null;
    const offers = featureAddonOffers({
        paidServices: sources.paidServices,
        platformModules: sources.platformModules,
        plan: eventOwnPlan(sources.planTiers, sources.billing),
        eventModules: sources.eventModules,
        ownedAddons: sources.billing.addons,
        mode,
    });
    const saveMyDate = offers.find((offer) => !offer.retired && offer.service.grantsModuleKey === SAVE_MY_DATE_MODULE_KEY);
    if (!saveMyDate) return null;
    const draftRsvp = offers.find((offer) => offer.added && offer.service.grantsModuleKey === RSVP_MODULE_KEY)?.service ?? null;
    return { mode, saveMyDate, draftRsvp };
}

// Whether Publish shows the add-on step: an add-on is sold, and buying isn't paused by a withdrawal.
export function opensInvitationAddonStep(sources: AddonStepSources & { withdrawals: WithdrawalResponseDto[] }): boolean {
    const step = invitationAddonStep(sources);
    if (!step) return false;
    return step.mode === 'draft' || !withdrawalPurchaseBlocks(sources.withdrawals, sources.billing.orders).storageBlocked;
}

// Only the event's main host may buy, as on the event's own pages (usePurchaseBlock).
export function isPrimaryHostOf(eventId: string, memberships: EventMemberResponseDto[], event: Pick<EventDetailResponseDto, 'hosts'>): boolean {
    const member = memberships.find((membership) => membership.eventId === eventId && !membership.deletedAt);
    return isPrimaryHost(event.hosts, member?.id);
}

/**
 * A draft's activation quote without the invitation, which the step lists itself, and the RSVP it brings:
 * the plan and any other add-on the draft already opted into.
 */
export function draftQuoteOtherItems(breakdown: PriceBreakdown, step: InvitationAddonStep): PriceBreakdown {
    const stepCodes = new Set([step.saveMyDate.service.code, step.draftRsvp?.code]);
    return { ...breakdown, items: breakdown.items.filter((item) => !item.paidServiceCode || !stepCodes.has(item.paidServiceCode)) };
}

// A draft's opt-ins to change before its activation payment.
export function draftAddonChanges({ saveMyDate, draftRsvp }: InvitationAddonStep): { add: string[]; remove: string[] } {
    return { add: saveMyDate.added ? [] : [saveMyDate.service.code], remove: draftRsvp ? [draftRsvp.code] : [] };
}

/**
 * A draft's total: its activation quote (plan and the add-ons already opted into) with the step's
 * pending changes at catalogue price, which no discount touches. Null until the quote answers.
 */
export function draftAddonStepTotalMinor({ saveMyDate, draftRsvp }: InvitationAddonStep, activationTotalMinor: number | null): number | null {
    if (activationTotalMinor === null) return null;
    const added = saveMyDate.added ? 0 : saveMyDate.service.priceAmountMinor;
    return activationTotalMinor + added - (draftRsvp?.priceAmountMinor ?? 0);
}

// What a retry changes on the made event: the opt-ins it still lacks, and those the host has since dropped.
export function retryAddonChanges(chosen: string[], applied: string[]): { add: string[]; remove: string[] } {
    return { add: chosen.filter((code) => !applied.includes(code)), remove: applied.filter((code) => !chosen.includes(code)) };
}

// A new event's total before it is made, from the prices its cards show: the chosen length after the
// plan's promotion, plus the invitation when the plan sells it as an add-on. None when a price is missing or in another currency.
export function invitationPlanTotal(
    plan: PlanTierResponseDto | null | undefined,
    option: CoverageOptionResponseDto | null | undefined,
    addon: PaidServiceResponseDto | null,
): { amountMinor: number; currency: string } | null {
    const price = plan && option ? getOptionPriceDetails(plan, option) : null;
    if (!price) return null;
    if (addon && addon.priceCurrency !== price.currency) return null;
    return { amountMinor: price.amountMinor + (addon?.priceAmountMinor ?? 0), currency: price.currency };
}
