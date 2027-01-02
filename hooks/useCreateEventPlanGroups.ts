'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { type MarketingPlanOption, useMarketingPlanOptions } from '@/hooks/useMarketingPlanOptions';
import { usePlanNameCopy } from '@/hooks/usePlanName';
import type { Locale } from '@/i18n/config';
import { groupPrice, type PlanGroup, planGroups, type WizardGroup, wizardGroups } from '@/lib/createEventProducts';
import { formatLandingAmount } from '@/lib/landingPricing';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

export type PlanGroupView = WizardGroup & { name: string };

// The plans of the event type under the product each one is, for the plan step and its compare sheet.
export function useCreateEventPlanGroups() {
    const tPage = useTranslations('CreateEventPage');
    const locale = useLocale() as Locale;
    const planNameCopy = usePlanNameCopy();
    const { eventPlans, modules, media, trial } = useCreateEventForm();
    const { full, lite } = useMarketingPlanOptions({ plans: eventPlans, modules, media });
    // A design that is an event already stays on its plan, which is then shown as it is.
    const isLocked = trial?.isLocked ?? false;

    return useMemo(() => {
        const options = new Map<string, MarketingPlanOption>([...full, ...lite].map((option) => [option.config.code, option]));
        // In the order the form has them, so both settle on the same one of two at the same price.
        const plans = eventPlans.filter((plan) => options.has(plan.code));
        const sold: WizardGroup[] = isLocked ? planGroups(plans).map((group) => ({ ...group, base: null })) : wizardGroups(plans);
        const groups: PlanGroupView[] = sold.map((group) => ({
            ...group,
            name: group.product ? planNameCopy.product(group.product) : group.plans[0].name,
        }));
        return {
            groups,
            options,
            plans,
            // The badge is for the plans that take guests, or for every plan when none does.
            isFull: (code: string) => full.some((option) => option.config.code === code),
            // "49€", or "From 49€" with more than one price; none while nothing is on sale.
            priceLabel: (group: Pick<PlanGroup, 'plans'>): string | null => {
                const price = groupPrice(group);
                if (!price) return null;
                const amount = formatLandingAmount(price.amountMinor, price.currency, locale);
                return price.from ? tPage('typeStartingPrice', { price: amount }) : amount;
            },
        };
    }, [eventPlans, full, isLocked, lite, locale, planNameCopy, tPage]);
}
