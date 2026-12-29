'use client';

import { useMemo } from 'react';

import { useEventBilling } from '@/hooks/useBilling';
import { useCampaignPriceClock } from '@/hooks/useCampaignPriceClock';
import type {
    EventModuleResponseDto,
    EventStatus,
    EventUsageResponseDto,
    PaidServiceResponseDto,
    PlanTierResponseDto,
    PlatformModuleResponseDto,
} from '@/lib/api/types';
import { promotedOptionAmountMinor } from '@/lib/billing';
import { featureAddonOffers } from '@/lib/featureAddons';
import { findPlanByCode, liveInitialOptions } from '@/lib/planTiers';

/**
 * Plan, add-on and activation-price facts the host dashboard overview renders.
 * Kept out of the component so the overview stays a render shell.
 */
export function useEventOverviewPlan({
    eventId,
    eventStatus,
    eventUsage,
    planTiers: allPlanTiers,
    paidServices,
    modules,
    eventModules,
}: {
    eventId: string;
    eventStatus: EventStatus;
    eventUsage: EventUsageResponseDto | null;
    planTiers: PlanTierResponseDto[];
    paidServices: PaidServiceResponseDto[];
    modules: PlatformModuleResponseDto[];
    eventModules: EventModuleResponseDto[];
}) {
    const billing = useEventBilling(eventId, eventStatus === 'DRAFT');
    // A draft keeps its plan after the plan is hidden or archived; the public list doesn't.
    const ownPlan = billing.data?.plan ?? null;
    const planSource = useMemo(() => (ownPlan ? [ownPlan] : allPlanTiers), [allPlanTiers, ownPlan]);
    // The draft's price changes when a campaign starts or ends, so it is worked out again then.
    const planTiers = useCampaignPriceClock(planSource) ?? planSource;

    return useMemo(() => {
        const listedPlan = eventUsage ? findPlanByCode(planTiers, 'EVENT', eventUsage.planTier) : undefined;
        const currentPlan = ownPlan ?? listedPlan;
        const pickedAddons = billing.data?.addons ?? [];
        const activeAddonCodes = new Set(pickedAddons.map((addon) => addon.code));
        // An add-on picked before its feature joined the plan is no longer charged, so it is not listed either.
        const includedCodes = new Set(
            paidServices
                .filter((service) => service.grantsModuleKey && currentPlan?.moduleKeys.includes(service.grantsModuleKey))
                .map((service) => service.code),
        );
        const selectedAddons = pickedAddons.filter((addon) => !includedCodes.has(addon.code));
        // The draft's duration comes from the billing view; the event response
        // doesn't carry it. A plan lists live durations only, so a duration
        // retired since it was picked is simply not found.
        const durationOptions = currentPlan ? liveInitialOptions(currentPlan) : [];
        const savedOptionId = billing.data?.coverageOptionId ?? null;
        const currentOption = durationOptions.find((option) => option.id === savedOptionId) ?? null;
        const durationUnavailable = Boolean(currentPlan && billing.data && !currentOption);
        const moduleUnlocks = paidServices.filter(
            (service) =>
                service.kind === 'MODULE_UNLOCK' &&
                service.grantsModuleKey &&
                !currentPlan?.moduleKeys.includes(service.grantsModuleKey) &&
                (service.planTierIds.length === 0 || (currentPlan ? service.planTierIds.includes(currentPlan.id) : false)),
        );
        // Activation charges the draft's duration, after the plan's promotion,
        // plus any module unlocks the draft opted into.
        const activationTotal =
            !currentPlan || !currentOption
                ? null
                : promotedOptionAmountMinor(currentOption, currentPlan) +
                  moduleUnlocks.filter((service) => activeAddonCodes.has(service.code)).reduce((sum, service) => sum + service.priceAmountMinor, 0);

        const enabledModuleKeys = new Set(modules.filter((module_) => module_.isEnabled).map((module_) => module_.moduleKey));
        const availableModuleKeys = new Set(eventModules.filter((module_) => module_.isAvailable).map((module_) => module_.moduleKey));

        return {
            currentPlan,
            currentOption,
            savedOptionId,
            durationOptions,
            durationUnavailable,
            selectedAddons,
            // Whether the Add-ons page has something for this draft: its picks, or what it can still add.
            sellsAddons:
                eventStatus === 'DRAFT' &&
                featureAddonOffers({ paidServices, platformModules: modules, plan: currentPlan, eventModules, ownedAddons: selectedAddons, mode: 'draft' })
                    .length > 0,
            activationTotal,
            isBillingLoading: billing.isLoading,
            wishlistAvailable: availableModuleKeys.has('wishlist') || moduleUnlocks.some((service) => service.grantsModuleKey === 'wishlist' && activeAddonCodes.has(service.code)),
            includedModuleKeys:
                currentPlan?.moduleKeys.filter((moduleKey) => enabledModuleKeys.has(moduleKey) && availableModuleKeys.has(moduleKey)) ?? [],
        };
    }, [billing.data, billing.isLoading, eventModules, eventStatus, eventUsage, modules, ownPlan, paidServices, planTiers]);
}
