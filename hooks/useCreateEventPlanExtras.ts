'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import type { PlanGroupView, useCreateEventPlanGroups } from '@/hooks/useCreateEventPlanGroups';
import { pricedExtraIcon, usePricedExtraCopy } from '@/hooks/usePricedExtraCopy';
import type { PricedExtraView } from '@/hooks/usePricedExtras';
import type { Locale } from '@/i18n/config';
import { boughtWithExtras, extrasAfterTap, FULL_PACKAGE, type GroupSizes, groupSizes, lengthsWithExtras } from '@/lib/createEventProducts';
import { savingAgainstSingles } from '@/lib/createEventTrial';
import { extrasOfPlan, invitationExtras, invitationVariants, type PricedExtraId } from '@/lib/invitationExtras';
import { trialExtras } from '@/lib/invitationTrial/details';
import { formatLandingAmount, pickedLandingDuration } from '@/lib/landingPricing';
import { liveInitialOptions } from '@/lib/planTiers';
import { bySortOrder } from '@/lib/sortOrder';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';
import { useCreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

// isFixed: ticked, and it can't be taken out.
export type PlanTickRowView<Id extends string> = Omit<PricedExtraView, 'href' | 'id'> & { id: Id; isFixed?: boolean };
export type PlanExtraRowView = PlanTickRowView<PricedExtraId>;
export type PlanExtrasTotalView = {
    label: string;
    amount: string;
    // The price before a sale.
    listAmount?: string | null;
    saving: string | null;
    // What buying them together takes off.
    discount?: { label: string; amount: string } | null;
};

// The invitation with its extras, on the plan step: what is ticked, what it adds up to and how many guests Social Feed is
// for. null for any other product. The plan picked is all there is to it: what is ticked is read from it, and a tap picks
// another plan.
export function useCreateEventPlanExtras(group: PlanGroupView | undefined, { options, plans: onSale }: ReturnType<typeof useCreateEventPlanGroups>) {
    const t = useTranslations('PriceBreakdown');
    const locale = useLocale() as Locale;
    const copy = usePricedExtraCopy();
    const { selectedCode, durationPicks, onSelectPlanDuration, trial } = useCreateEventForm();
    const design = useCreateEventTrialContext();
    // What was ticked before Social Feed; at first, what the design being published has beside it.
    const [before, setBefore] = useState<PricedExtraId[]>(() => (design?.extras ?? []).filter((id) => id !== FULL_PACKAGE));
    const selected = options.get(selectedCode);
    const months = selected ? pickedLandingDuration(selected.presentation, durationPicks[selectedCode]).months : null;

    return useMemo(() => {
        const plan = selected?.config;
        if (!group?.base || !plan || months === null) return null;
        const plans = invitationVariants(onSale);
        const ticked = extrasOfPlan(plans, plan);
        const view = invitationExtras(plans, ticked, { months, keep: plan });
        if (!view) return null;

        const pick = (extras: PricedExtraId[], length: number) => {
            const next = boughtWithExtras(plans, extras, length, plan);
            if (next) onSelectPlanDuration(next.plan.code, next.option.id);
            return next;
        };
        const optionOf = (code: string) => {
            const found = group.plans.find((entry) => entry.code === code);
            return found && liveInitialOptions(found).find((entry) => entry.months === view.months);
        };
        const sizes: GroupSizes = ticked.includes(FULL_PACKAGE)
            ? groupSizes({
                  ...group,
                  plans: group.plans.filter((entry) => extrasOfPlan(plans, entry).includes(FULL_PACKAGE) && optionOf(entry.code)).sort(bySortOrder),
              })
            : { kind: 'none' };
        const singles = trial ? trial.saving : savingAgainstSingles(onSale, plan, optionOf(plan.code) ?? null);
        const savingMinor = view.savingMinor || (singles?.amountMinor ?? 0);

        return {
            base: view.base,
            months: view.months,
            lengths: lengthsWithExtras(plans, ticked, plan),
            heading: copy.heading,
            rows: view.extras.map(({ id, state, amountMinor, currency }): PlanExtraRowView => ({
                id,
                name: copy.name(id),
                icon: pricedExtraIcon(id),
                tag: copy.tag(state === 'included' ? null : amountMinor, currency),
                checked: state !== 'offered',
                isLocked: state === 'included',
            })),
            total:
                ticked.length > 0
                    ? ({
                          label: t('total'),
                          amount: formatLandingAmount(view.totalMinor, view.currency, locale),
                          saving: savingMinor > 0 ? copy.saving(savingMinor, view.currency) : null,
                      } satisfies PlanExtrasTotalView)
                    : null,
            sizes,
            sizesName: copy.name(FULL_PACKAGE),
            onToggle: (id: PricedExtraId) => {
                if (view.extras.find((extra) => extra.id === id)?.state === 'included') return;
                if (!ticked.includes(FULL_PACKAGE)) setBefore(ticked);
                const next = pick(extrasAfterTap(plans, ticked, id, before, view.months), view.months);
                if (!next) return;
                // The design has them too, for its editor and the next time it is published. What was ticked before Social
                // Feed is kept with it.
                const now = extrasOfPlan(plans, next.plan);
                const isPackage = now.includes(FULL_PACKAGE);
                // The guest book is a section of it: paid for, so guests find it. Social Feed ticked alone leaves it as it is.
                if (!isPackage || id === 'wishbook') design?.showGuestBook(isPackage || now.includes('wishbook'));
                design?.setExtras(trialExtras(isPackage ? [...ticked, ...now] : now));
            },
            onSelectSize: (code: string) => {
                const option = optionOf(code);
                if (option) onSelectPlanDuration(code, option.id);
            },
            onSelectMonths: (length: number) => pick(ticked, length),
        };
    }, [before, copy, design, group, locale, months, onSale, onSelectPlanDuration, selected, t, trial]);
}
