'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';

import { useCreateEventPlanGroups } from '@/hooks/useCreateEventPlanGroups';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import { usePlanName, usePlanNameCopy, usePlanShortName } from '@/hooks/usePlanName';
import { useRadioGroupKeys } from '@/hooks/useRadioGroupKeys';
import { asksGuestCount, planBefore, planCardSummary, planHighlights, type PlanTileKey } from '@/lib/createEventPlanChoice';
import { groupOfPlan, groupSizes, planAfterGroup } from '@/lib/createEventProducts';
import { pickedLandingDuration } from '@/lib/landingPricing';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

export type PlanProductView = { id: string; name: string; price: string | null; selected: boolean };
export type PlanChipView = { planCode: string; label: string; selected: boolean };
export type PlanCardView = {
    code: string;
    name: string;
    summary: string;
    price: string;
    listPrice: string | null;
    isFull: boolean;
    previousName: string | null;
    highlights: { key: PlanTileKey; name: string }[];
    durations: { id: string; months: number }[];
    durationId: string;
};

// The plan step as plain values: the products, the sizes of the one picked, the card of the selected plan, and its
// durations.
export function useCreateEventWizardPlanStep() {
    const t = useTranslations('CreateEventPage.wizard.plan');
    const { media, selectedCode, durationPicks, onSelectPlan, onSelectPlanDuration, isPlansLoading, selectedEventType } = useCreateEventForm();
    const { groups, options, isFull, priceLabel } = useCreateEventPlanGroups();
    const moduleCopy = useModuleCopy(selectedEventType);
    const planNameCopy = usePlanNameCopy();
    const planName = usePlanShortName();
    // With the guests, so two sizes offered by name never read the same.
    const fullPlanName = usePlanName();
    const group = groupOfPlan(groups, selectedCode);
    const selectedPlan = options.get(selectedCode)?.config;
    // With one product there is nothing to choose between, so its buttons are left out.
    const hasProducts = groups.length > 1;

    const products: PlanProductView[] = useMemo(
        () =>
            hasProducts
                ? groups.map((entry) => ({ id: entry.id, name: entry.name, price: priceLabel(entry), selected: entry.id === group?.id }))
                : [],
        [group?.id, groups, hasProducts, priceLabel],
    );

    const sizes = useMemo(() => {
        const found = group ? groupSizes(group) : null;
        const chips = (): PlanChipView[] => {
            if (found?.kind === 'guests')
                return found.chips.map((chip) => ({
                    planCode: chip.planCode,
                    label: t(chip.kind, { count: chip.count }),
                    selected: chip.planCode === selectedCode,
                }));
            if (found?.kind === 'names')
                return found.plans.map((plan) => ({ planCode: plan.code, label: fullPlanName(plan), selected: plan.code === selectedCode }));
            return [];
        };
        return { byName: found?.kind === 'names', chips: chips() };
    }, [fullPlanName, group, selectedCode, t]);

    const card: PlanCardView | null = useMemo(() => {
        const option = options.get(selectedCode);
        if (!option) return null;
        const previous = planBefore(group?.plans ?? [], selectedCode);
        const duration = pickedLandingDuration(option.presentation, durationPicks[option.config.code]);
        return {
            code: option.config.code,
            // The guests are on the line below.
            name: planName(option.config),
            summary: planCardSummary(option.config, option.presentation.audience, option.presentation.storage),
            price: duration.price,
            listPrice: duration.listPrice,
            isFull: isFull(option.config.code),
            previousName: previous ? planName(previous) : null,
            highlights: planHighlights(option.config, previous, selectedEventType).map((key) => ({
                key,
                name: key === 'save_my_date' ? planNameCopy.product('INVITATION') : moduleCopy(key).name,
            })),
            durations: option.presentation.durations.map(({ id, months }) => ({ id, months })),
            durationId: duration.id,
        };
    }, [durationPicks, group?.plans, isFull, moduleCopy, options, planName, planNameCopy, selectedCode, selectedEventType]);

    const onSelectProduct = useCallback(
        (id: string) => {
            const next = groups.find((entry) => entry.id === id);
            const plan = next && next.id !== group?.id ? planAfterGroup(next, selectedPlan) : undefined;
            if (plan) onSelectPlan(plan.code);
        },
        [group?.id, groups, onSelectPlan, selectedPlan],
    );
    const onProductKeyDown = useRadioGroupKeys(
        products.map((product) => product.id),
        group?.id ?? null,
        onSelectProduct,
    );
    const onChipKeyDown = useRadioGroupKeys(
        sizes.chips.map((chip) => chip.planCode),
        sizes.chips.some((chip) => chip.selected) ? selectedCode : null,
        onSelectPlan,
    );

    const guestQuestion = t('heading');
    // With one product, the step asks for the guests at once (not for a plan that takes none).
    const asksGuestsFirst = !hasProducts && !sizes.byName && asksGuestCount(selectedPlan);

    return {
        isLoading: isPlansLoading || !media,
        isEmpty: options.size === 0,
        heading: asksGuestsFirst ? guestQuestion : t('headingLite'),
        products,
        chips: sizes.chips,
        // The guest question as a second heading, under the products.
        sizesHeading: hasProducts && !sizes.byName && sizes.chips.length > 0 ? guestQuestion : null,
        // What the chips are sizes of, when no heading says it.
        sizesLabel: sizes.byName ? (group?.name ?? null) : null,
        // The compare sheet lists every plan; with only one there is nothing to compare.
        canCompare: options.size > 1,
        card,
        onSelectPlan,
        onSelectProduct,
        onProductKeyDown,
        onChipKeyDown,
        onDurationChange: (optionId: string) => {
            if (card) onSelectPlanDuration(card.code, optionId);
        },
    };
}
