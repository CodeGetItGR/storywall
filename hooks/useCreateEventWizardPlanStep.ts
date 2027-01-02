'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';

import { type PlanPicksView, useCreateEventPicks } from '@/hooks/useCreateEventPicks';
import { type PlanExtraRowView, type PlanExtrasTotalView, useCreateEventPlanExtras } from '@/hooks/useCreateEventPlanExtras';
import { useCreateEventPlanGroups } from '@/hooks/useCreateEventPlanGroups';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import { usePlanName, usePlanNameCopy, usePlanShortName } from '@/hooks/usePlanName';
import { useRadioGroupKeys } from '@/hooks/useRadioGroupKeys';
import { asksGuestCount, planBefore, planCardSummary, planHighlights, type PlanTileKey } from '@/lib/createEventPlanChoice';
import { groupOfPlan, type GroupSizes, groupSizes, planAfterGroup } from '@/lib/createEventProducts';
import type { PricedExtraId } from '@/lib/invitationExtras';
import { pickedLandingDuration } from '@/lib/landingPricing';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

export type PlanProductView = { id: string; name: string; price: string | null; selected: boolean };
export type PlanChipView = { planCode: string; label: string; selected: boolean };
export type PlanCardView = {
    code: string;
    name: string;
    summary: string;
    // null: the total under it says it.
    price: string | null;
    listPrice: string | null;
    isFull: boolean;
    previousName: string | null;
    highlights: { key: PlanTileKey; name: string }[];
    durations: { id: string; months: number }[];
    durationId: string;
};

// What the invitation's card lists under its length.
export type PlanExtrasView = {
    heading: string;
    rows: PlanExtraRowView[];
    chips: PlanChipView[];
    sizesHeading: string | null;
    sizesLabel: string | null;
    total: PlanExtrasTotalView | null;
};

// The plan step as plain values: the products, the sizes of the one picked, the card of the selected plan, and its
// durations.
export function useCreateEventWizardPlanStep() {
    const t = useTranslations('CreateEventPage.wizard.plan');
    const { media, selectedCode, durationPicks, onSelectPlan, onSelectPlanDuration, isPlansLoading, missingProducts, selectedEventType, trial } =
        useCreateEventForm();
    const planGroups = useCreateEventPlanGroups();
    const { groups, options, isFull, priceLabel } = planGroups;
    const moduleCopy = useModuleCopy(selectedEventType);
    const planNameCopy = usePlanNameCopy();
    const planName = usePlanShortName();
    // With the guests, so two sizes offered by name never read the same.
    const fullPlanName = usePlanName();
    // Where every price comes from a price table: products to tick, in place of the buttons, the sizes and the extras.
    const picks = useCreateEventPicks(options);
    const group = picks ? undefined : groupOfPlan(groups, selectedCode);
    const selectedPlan = options.get(selectedCode)?.config;
    // The invitation, whose card lists the extras to tick.
    const invitation = useCreateEventPlanExtras(group, planGroups);
    // With one product there is nothing to choose between, so its buttons are left out.
    const hasProducts = !picks && groups.length > 1;

    const products: PlanProductView[] = useMemo(
        () =>
            hasProducts
                ? groups.map((entry) => ({ id: entry.id, name: entry.name, price: priceLabel(entry), selected: entry.id === group?.id }))
                : [],
        [group?.id, groups, hasProducts, priceLabel],
    );

    const sizes = useMemo(() => {
        const own: GroupSizes | null = group && !group.base ? groupSizes(group) : null;
        const found = invitation?.sizes ?? own;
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
    }, [fullPlanName, group, invitation?.sizes, selectedCode, t]);

    const card: PlanCardView | null = useMemo(() => {
        // With extras it stays the card of the invitation alone; they are listed below with their own prices.
        const option = options.get(invitation?.base.code ?? selectedCode);
        if (!option) return null;
        const previous = invitation ? undefined : planBefore(group?.plans ?? [], selectedCode);
        const lengthId = invitation
            ? option.presentation.durations.find(({ months }) => months === invitation.months)?.id
            : durationPicks[option.config.code];
        const duration = pickedLandingDuration(option.presentation, lengthId);
        // The storage is the event's, which an extra can raise.
        const { storage } = (options.get(selectedCode) ?? option).presentation;
        // The guests are said once: by the slider when there is one.
        const audience = picks && picks.stops.length > 1 ? null : option.presentation.audience;
        return {
            code: option.config.code,
            // The guests are on the line below.
            name: invitation ? planNameCopy.product('INVITATION') : planName(option.config),
            summary: planCardSummary(option.config, audience, storage),
            price: picks ? null : duration.price,
            listPrice: picks ? null : duration.listPrice,
            isFull: !picks && isFull(option.config.code),
            previousName: previous ? planName(previous) : null,
            highlights: planHighlights(option.config, previous, selectedEventType).map((key) => ({
                key,
                name: key === 'save_my_date' ? planNameCopy.product('INVITATION') : moduleCopy(key).name,
            })),
            durations: option.presentation.durations
                .filter(({ months }) => !invitation || invitation.lengths.includes(months))
                .map(({ id, months }) => ({ id, months })),
            durationId: duration.id,
        };
    }, [durationPicks, group?.plans, invitation, isFull, moduleCopy, options, picks, planName, planNameCopy, selectedCode, selectedEventType]);

    const onSelectProduct = useCallback(
        (id: string) => {
            const next = groups.find((entry) => entry.id === id);
            const plan = next && next.id !== group?.id ? (next.base ?? planAfterGroup(next, selectedPlan)) : undefined;
            if (plan) onSelectPlan(plan.code);
        },
        [group?.id, groups, onSelectPlan, selectedPlan],
    );
    const onProductKeyDown = useRadioGroupKeys(
        products.map((product) => product.id),
        group?.id ?? null,
        onSelectProduct,
    );
    const onSelectSize = invitation?.onSelectSize ?? onSelectPlan;
    const onChipKeyDown = useRadioGroupKeys(
        sizes.chips.map((chip) => chip.planCode),
        sizes.chips.some((chip) => chip.selected) ? selectedCode : null,
        onSelectSize,
    );

    const guestQuestion = t('heading');
    // With one product, the step asks for the guests at once (not for a plan that takes none).
    const asksGuestsFirst = !picks && !hasProducts && !invitation && !sizes.byName && asksGuestCount(selectedPlan);

    const extras: PlanExtrasView | null =
        invitation && invitation.rows.length > 0
            ? {
                  heading: invitation.heading,
                  rows: invitation.rows,
                  chips: sizes.chips,
                  sizesHeading: sizes.byName ? null : guestQuestion,
                  sizesLabel: sizes.byName ? invitation.sizesName : null,
                  total: invitation.total,
              }
            : null;
    // The invitation is one row there, whatever is ticked.
    const compared = groups.reduce((count, entry) => count + (entry.base ? 1 : entry.plans.length), 0);

    return {
        isLoading: isPlansLoading || !media,
        isEmpty: options.size === 0,
        heading: asksGuestsFirst ? guestQuestion : t('headingLite'),
        // What was asked for and isn't sold for this event type.
        missing: missingProducts.length > 0 ? t('missing', { product: missingProducts.map(planNameCopy.product).join(', ') }) : null,
        picks: picks satisfies PlanPicksView | null,
        products,
        // The invitation asks for the guests on its card.
        chips: invitation ? [] : sizes.chips,
        // The guest question as a second heading, under the products.
        sizesHeading: hasProducts && !sizes.byName && sizes.chips.length > 0 ? guestQuestion : null,
        // What the chips are sizes of, when no heading says it.
        sizesLabel: sizes.byName ? (group?.name ?? null) : null,
        // The compare sheet lists every plan; with only one there is nothing to compare. A design is published on the
        // invitation.
        canCompare: !picks && !trial && compared > 1,
        card,
        extras,
        onToggleExtra: (id: PricedExtraId) => invitation?.onToggle(id),
        onSelectPlan: onSelectSize,
        onSelectProduct,
        onProductKeyDown,
        onChipKeyDown,
        onDurationChange: (optionId: string) => {
            if (!card) return;
            const months = card.durations.find((duration) => duration.id === optionId)?.months;
            if (!invitation) onSelectPlanDuration(card.code, optionId);
            else if (months !== undefined) invitation.onSelectMonths(months);
        },
    };
}
