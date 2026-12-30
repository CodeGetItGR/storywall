'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import type { BillingUpgradeTarget } from '@/hooks/useEventBillingPanel';
import { usePlanName } from '@/hooks/usePlanName';
import type { PlanTierResponseDto } from '@/lib/api/types';
import { formatMoney } from '@/lib/billing';
import { formatBytes, formatSignedDelta, numberFormat } from '@/lib/format';
import { buildPlanUpgradeDiff } from '@/lib/planUpgradeDiff';
import { routes } from '@/lib/routes';
import { pickedUpgradeDuration, upgradeDurations } from '@/lib/upgradeOptions';

export type BillingUpgradeRow = {
    code: string;
    name: string;
    // The durations this plan can be upgraded to, shortest first, and the one picked.
    durations: { id: string; months: number }[];
    durationId: string;
    // How much later coverage ends with the picked duration; 0 for none.
    monthsAdded: number;
    href: string;
    // What the host pays now, as "{amount} now".
    priceLabel: string;
    buttonLabel: string;
    // Full upgrade name, duration and price, for screen readers: the visible label drops them.
    buttonAriaLabel: string;
    listPriceLabel: string | null;
    discountLabel: string | null;
    // The new limits and how many features the target adds, as the card's check lines.
    chips: string[];
    // Features the current plan has that the target drops, listed in red.
    removedModuleKeys: string[];
};

/**
 * One compact, fully labelled row per upgrade target, priced at the duration
 * picked on it (the shortest until one is). Chips show the new limits and how
 * many features the target adds; features the target drops are listed apart.
 */
export function useBillingUpgradeRows({
    eventId,
    targets,
    currentPlan,
    extraStorageBytes,
    picks,
}: {
    eventId: string;
    targets: BillingUpgradeTarget[];
    currentPlan: PlanTierResponseDto | null;
    // Storage packs survive an upgrade, so the new limit is the target plan's plus these.
    extraStorageBytes: number;
    // The duration picked on each row, keyed by plan code.
    picks: Record<string, string>;
}): BillingUpgradeRow[] {
    const t = useTranslations('EventPlanSettingsPage');
    const tDurations = useTranslations('Durations');
    const locale = useLocale();

    const planName = usePlanName();

    return useMemo(() => {
        const countFormat = numberFormat(locale);
        return targets.flatMap(({ entry, plan }) => {
            const duration = pickedUpgradeDuration(entry, picks[entry.planTierCode]);
            if (!duration) return [];

            // The server names a plan that isn't in the public list.
            const name = plan ? planName(plan) : entry.planTierName;
            const diff = currentPlan && plan ? buildPlanUpgradeDiff(currentPlan, plan) : null;
            const amount = formatMoney(locale, duration.payableAmountMinor, entry.currency);

            const chips = (diff?.limitChanges ?? []).map((change) => {
                // No difference against an unlimited side: there is nothing to subtract.
                const delta = change.current !== null && change.target !== null ? change.target - change.current : null;
                if (change.key === 'storage') {
                    if (change.target === null) return t('upgrade.storageUnlimited');
                    const label = t('upgrade.storage', { value: formatBytes(change.target + extraStorageBytes) });
                    return delta === null ? label : t('upgrade.withDelta', { value: label, delta: formatSignedDelta(delta, formatBytes) });
                }
                if (change.target === null) return t('upgrade.membersUnlimited');
                const label = t('upgrade.members', { count: change.target });
                return delta === null ? label : t('upgrade.withDelta', { value: label, delta: formatSignedDelta(delta, countFormat.format) });
            });
            if (diff && diff.addedModuleKeys.length > 0) chips.push(t('upgrade.features', { count: diff.addedModuleKeys.length }));

            return [
                {
                    code: entry.planTierCode,
                    name,
                    durations: upgradeDurations(entry).map((option) => ({ id: option.coverageOptionId, months: option.months })),
                    durationId: duration.coverageOptionId,
                    monthsAdded: duration.monthsAdded,
                    href: routes.events.checkoutReview(eventId, 'upgrade', { code: entry.planTierCode, option: duration.coverageOptionId }),
                    priceLabel: t('compare.upgradeDueNow', { amount }),
                    buttonLabel: t('upgrade.cta'),
                    buttonAriaLabel: t('upgrade.buttonAria', {
                        plan: name,
                        duration: tDurations('months', { count: duration.months }),
                        amount,
                    }),
                    listPriceLabel:
                        duration.gapAmountMinor !== duration.payableAmountMinor ? formatMoney(locale, duration.gapAmountMinor, entry.currency) : null,
                    discountLabel: entry.discountLabel ?? null,
                    chips,
                    removedModuleKeys: diff?.removedModuleKeys ?? [],
                },
            ];
        });
    }, [currentPlan, eventId, extraStorageBytes, locale, picks, planName, t, tDurations, targets]);
}
