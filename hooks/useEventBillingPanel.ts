'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import { useAppConfig } from '@/hooks/useAppConfig';
import { useEventBilling, useUpgradeOptions } from '@/hooks/useBilling';
import { useEventModules } from '@/hooks/useEventModules';
import { useEventSupportedModules } from '@/hooks/useEventTypeModules';
import { useEventUsage } from '@/hooks/useUsage';
import { billingCurrency, formatBillingDate, newestBillingOrder, paidBillingTotal } from '@/lib/billing';
import { featureAddonMode, featureAddonOffers, soldOnPlan, storagePackOffers } from '@/lib/featureAddons';
import { scopedPlans } from '@/lib/planTiers';

const ORDER_PREVIEW_COUNT = 6;

/**
 * Every derived fact, mutation and dialog flag the billing section renders.
 * The panels under components/manage/billing stay declarative shells over this.
 */
export function useEventBillingPanel(eventId: string, { isDeleted = false, canPurchase }: { isDeleted?: boolean; canPurchase: boolean }) {
    const appConfigQuery = useAppConfig();
    const billing = useEventBilling(eventId, true);

    const [showAllOrders, setShowAllOrders] = useState(false);

    const data = billing.data;
    const eventPlans = useMemo(() => scopedPlans(appConfigQuery.data?.planTiers ?? [], 'EVENT'), [appConfigQuery.data?.planTiers]);
    const currentPlan = useMemo(() => eventPlans.find((plan) => plan.code === data?.planTierCode) ?? null, [data?.planTierCode, eventPlans]);
    // upgrade-options 404s on purpose for a deleted event, and nothing can be
    // bought for it — keep billing (the refund shows there) and drop the rest.
    // Usage is skipped too: a deleted event has no limits left to show.
    // It is also 403 (4006) for anyone but the main host, so co-hosts skip it.
    const upgradeOptions = useUpgradeOptions(eventId, !isDeleted && canPurchase);
    const usageQuery = useEventUsage(isDeleted ? null : eventId);
    // Every target the server offers, not just the next tier: a host can jump
    // straight to the top plan and pay the difference once. The server entry
    // (one per plan, with its eligible durations) stays the source of truth even
    // when the catalog can't resolve its plan.
    const upgradeTargets = useMemo(
        () =>
            (upgradeOptions.data ?? []).map((entry) => ({
                entry,
                plan: eventPlans.find((plan) => plan.code === entry.planTierCode) ?? null,
            })),
        [eventPlans, upgradeOptions.data],
    );
    // What the plan sells besides feature add-ons, which featureAddonCount below counts once filtered
    // to what the event can use. No storage packs on a plan with unlimited storage (KAN-248).
    const paidAddonOffers = useMemo(() => {
        if (isDeleted) return [];
        const services = appConfigQuery.data?.paidServices ?? [];
        const others = services.filter(
            (service) => service.kind !== 'STORAGE_PACK' && service.kind !== 'MODULE_UNLOCK' && soldOnPlan(service, currentPlan),
        );
        return [...storagePackOffers(services, currentPlan), ...others];
    }, [appConfigQuery.data?.paidServices, currentPlan, isDeleted]);
    // Feature add-ons the Add-ons page sells this event (KAN-82); a draft can add them too.
    const eventModules = useEventModules(isDeleted ? null : eventId);
    // Only modules the event's type supports are sold (KAN-247): none counted until that's known.
    const supportedModules = useEventSupportedModules(isDeleted ? null : eventId);
    const featureAddonCount = useMemo(
        () =>
            isDeleted || !supportedModules.data
                ? 0
                : featureAddonOffers({
                      paidServices: appConfigQuery.data?.paidServices ?? [],
                      platformModules: appConfigQuery.data?.modules ?? [],
                      plan: currentPlan,
                      eventModules: eventModules.data ?? [],
                      supportedModuleKeys: supportedModules.data,
                      ownedAddons: data?.addons ?? [],
                      mode: featureAddonMode(data?.eventStatus),
                  }).length,
        [
            appConfigQuery.data?.modules,
            appConfigQuery.data?.paidServices,
            currentPlan,
            data?.addons,
            data?.eventStatus,
            eventModules.data,
            isDeleted,
            supportedModules.data,
        ],
    );
    const insights = useMemo(() => {
        if (!data) return null;

        return {
            lastOrder: newestBillingOrder(data.orders),
            activationOrder: newestBillingOrder(data.orders, 'ACTIVATION'),
            paidTotalMinor: paidBillingTotal(data.orders),
            orderCurrency: billingCurrency(data.orders),
        };
    }, [data]);

    const handleShowAllOrders = useCallback(() => setShowAllOrders(true), []);
    const handleRetry = useCallback(() => {
        void appConfigQuery.refetch();
        void billing.refetch();
        void upgradeOptions.refetch();
        void usageQuery.refetch();
    }, [appConfigQuery, billing, upgradeOptions, usageQuery]);

    const derived = useMemo(() => {
        if (!data || !insights) return null;

        // A renewal writes an order every month, so a long-running event's history
        // grows without bound. Show a recent window until the host asks for the rest.
        const visibleOrders = showAllOrders ? data.orders : data.orders.slice(0, ORDER_PREVIEW_COUNT);

        return {
            canManageAddons: (data.eventStatus === 'ACTIVE' && paidAddonOffers.length > 0) || featureAddonCount > 0,
            hasFeatureAddons: featureAddonCount > 0,
            visibleOrders,
            hiddenOrderCount: data.orders.length - visibleOrders.length,
        };
    }, [data, featureAddonCount, insights, paidAddonOffers.length, showAllOrders]);

    return {
        data,
        insights,
        derived,
        currentPlan,
        upgradeTargets,
        // A usage failure only hides the limit facts; it never blocks billing.
        usage: usageQuery.data ?? null,
        platformModules: appConfigQuery.data?.modules ?? [],
        paidAddonOffers,
        isLoading: appConfigQuery.isLoading || billing.isLoading || upgradeOptions.isLoading || usageQuery.isLoading,
        hasError: Boolean(appConfigQuery.error || billing.error || upgradeOptions.error) || !data || !insights || !derived,
        handleRetry,
        // Orders
        handleShowAllOrders,
    };
}

export type EventBillingPanel = ReturnType<typeof useEventBillingPanel>;

export type BillingData = NonNullable<EventBillingPanel['data']>;
export type BillingInsights = NonNullable<EventBillingPanel['insights']>;
export type BillingDerived = NonNullable<EventBillingPanel['derived']>;
export type BillingUpgradeTarget = EventBillingPanel['upgradeTargets'][number];

/** Billing dates render as a localised date, or the section's "not set" dash. */
export function useBillingDate() {
    const locale = useLocale();
    const t = useTranslations('EventPlanSettingsPage');
    return useCallback((value: string | null) => formatBillingDate(locale, value) ?? t('emptyDate'), [locale, t]);
}
