'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import { type PlanGroupView, useCreateEventPlanGroups } from '@/hooks/useCreateEventPlanGroups';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import { usePlanShortName } from '@/hooks/usePlanName';
import type { PlanTierResponseDto } from '@/lib/api/types';
import { compareLine, joinFeatureNames, planBefore } from '@/lib/createEventPlanChoice';
import { groupOfPlan } from '@/lib/createEventProducts';
import { leaveWizardEntry, pushWizardEntry } from '@/lib/createEventWizardHistory';
import { CREATE_EVENT_SHEET_PARAM, PLANS_SHEET, withWizardParams } from '@/lib/createEventWizardUrl';
import { pickedLandingDuration, planLimitsLine } from '@/lib/landingPricing';
import { parseSiteProduct } from '@/lib/site/products';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

export type PlansSheetRow = { code: string; name: string; summary: string; line: string | null; price: string };
// The plans of one product. No name when nothing else is sold, or when its one plan already says it. The line is what
// every size includes, said once.
export type PlansSheetGroup = { id: string; name: string | null; line: string | null; rows: PlansSheetRow[] };

// The compare sheet: open while the URL has sheet=plans (its own history entry, so Back closes it),
// a pick that only counts once "Choose" is tapped, and its rows as plain values.
export function useCreateEventPlansSheet() {
    const t = useTranslations('CreateEventPage.wizard.plans');
    const tPage = useTranslations('CreateEventPage');
    const tPricing = useTranslations('LandingPage.pricing');
    const searchParams = useSearchParams();
    const { selectedCode, onSelectPlan, selectedEventType } = useCreateEventForm();
    const { groups, options, priceLabel } = useCreateEventPlanGroups();
    const planName = usePlanShortName();
    const moduleCopy = useModuleCopy(selectedEventType);
    const isOpen = searchParams.get(CREATE_EVENT_SHEET_PARAM) === PLANS_SHEET;
    // A tapped row; null until then, so the sheet shows the plan picked on the step.
    const [tapped, setPending] = useState<string | null>(null);
    // The invitation is one row, whatever is ticked with it on the step.
    const selectedRow = groupOfPlan(groups, selectedCode)?.base?.code ?? selectedCode;
    const pending = tapped ?? selectedRow;

    // Copy rows 37-39: "{features}", "{features} and more", "Everything in {plan}, plus {features}",
    // and the reused "Everything in {plan}".
    const lineText = useCallback(
        (plan: PlanTierResponseDto, previous: PlanTierResponseDto | undefined): string => {
            const line = compareLine(plan, previous, selectedEventType);
            const names = (keys: string[]) => joinFeatureNames(keys.map((key) => moduleCopy(key).name));
            const previousName = previous ? planName(previous) : '';
            if (line.kind === 'own') return line.more ? t('andMore', { features: names(line.keys) }) : names(line.keys);
            if (line.kind === 'plus') return t('everythingInPlus', { plan: previousName, features: names(line.keys) });
            return tPricing('everythingIn', { plan: previousName });
        },
        [moduleCopy, planName, selectedEventType, t, tPricing],
    );

    const sheetGroups: PlansSheetGroup[] = useMemo(() => {
        const toGroup = (group: PlanGroupView): PlansSheetGroup => {
            // The sizes of a price table include the same things, so the product says them once and a row is its size.
            const isTable = !group.base && group.plans.length > 1 && group.plans.every((plan) => parseSiteProduct(plan.product));
            const isOnlyProduct = groups.length === 1 && !isTable;
            const rows = (group.base ? [group.base] : group.plans).flatMap((plan): PlansSheetRow[] => {
                const card = options.get(plan.code)?.presentation;
                if (!card) return [];
                const name = group.base ? group.name : planName(plan);
                const price = isOnlyProduct
                    ? tPage('typeStartingPrice', { price: pickedLandingDuration(card, card.defaultDurationId).price })
                    : (priceLabel({ plans: [plan] }) ?? '');
                if (isTable && card.audience) return [{ code: plan.code, name: card.audience, summary: card.storage, line: null, price }];
                return [{ code: plan.code, name, summary: planLimitsLine(card), line: lineText(plan, planBefore(group.plans, plan.code)), price }];
            });
            const saysItself = rows.length === 1 && rows[0].name === group.name;
            return {
                id: group.id,
                name: isOnlyProduct || saysItself ? null : group.name,
                line: isTable ? lineText(group.plans[0], undefined) : null,
                rows,
            };
        };
        return groups.map(toGroup);
    }, [groups, lineText, options, planName, priceLabel, tPage]);

    // Each opening starts on the plan picked on the step.
    const open = useCallback(() => {
        setPending(null);
        pushWizardEntry(withWizardParams(new URL(window.location.href), { [CREATE_EVENT_SHEET_PARAM]: PLANS_SHEET }), 'sheet');
    }, []);
    const close = useCallback(() => {
        leaveWizardEntry('sheet', withWizardParams(new URL(window.location.href), { [CREATE_EVENT_SHEET_PARAM]: null }));
    }, []);
    const choose = useCallback(() => {
        onSelectPlan(pending === selectedRow ? selectedCode : pending);
        setPending(null);
        close();
    }, [close, onSelectPlan, pending, selectedCode, selectedRow]);

    const pendingName = options.get(pending)?.presentation.name ?? '';
    return { isOpen, open, close, choose, pending, setPending, pendingName, groups: sheetGroups };
}
