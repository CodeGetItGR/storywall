'use client';

import type * as React from 'react';
import { useRef, useState } from 'react';

import { usePlanCreateAssignments } from '@/hooks/usePlanCreateAssignments';
import { usePlanCreateDurations } from '@/hooks/usePlanCreateDurations';
import { usePlanCreateSave } from '@/hooks/usePlanCreateSave';
import { usePlanNameWarning } from '@/hooks/usePlanNameWarning';
import { usePlanNoticeLines } from '@/hooks/usePlanNoticeLines';
import { parseDurationPrice } from '@/lib/adminPlanDurations';
import { codeFromName, defaultCurrency } from '@/lib/adminPlanForm';
import { NEW_PLAN_LIMITS, planLimitValues } from '@/lib/adminPlanLimits';
import { type Visibility, visibilityFlags } from '@/lib/adminVisibility';
import type { EventTypeConvention, PlanScope, PlanTierResponseDto, PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import type { NoticePlan } from '@/lib/planNotices';
import { nextSortOrder } from '@/lib/sortOrder';

export type UsePlanCreateFormArgs = {
    plans: PlanTierResponseDto[];
    eventTypes: PlatformEventTypeResponseDto[];
    modules: PlatformModuleResponseDto[];
    scope: PlanScope;
    initialEventTypeKey: EventTypeConvention | null;
    onCloseAction: () => void;
    onCreatedAction: (name: string) => void;
};

export function usePlanCreateForm({ plans, eventTypes, modules, scope, initialEventTypeKey, onCloseAction, onCreatedAction }: UsePlanCreateFormArgs) {
    const isEvent = scope === 'EVENT';
    // Every duration of an EVENT plan is sold in one currency, so it starts filled in.
    const startCurrency = isEvent ? defaultCurrency() : '';
    const formRef = useRef<HTMLFormElement>(null);
    const [name, setName] = useState('');
    const [codeOverride, setCodeOverride] = useState<string | null>(null);
    const [currency, setCurrency] = useState(startCurrency);
    const [limits, setLimits] = useState(NEW_PLAN_LIMITS);
    const [visibility, setVisibility] = useState<Visibility>('LIVE');
    const [isGiftable, setIsGiftable] = useState(true);
    const nameWarning = usePlanNameWarning(name);
    const assignments = usePlanCreateAssignments(eventTypes, modules, initialEventTypeKey);
    const durations = usePlanCreateDurations();
    const { savedPlan, isSaving, error, save, reset } = usePlanCreateSave({ scope, saveDurations: durations.saveAll });
    const { noticeLines } = usePlanNoticeLines(plans, assignments.orderedModules);

    // An event takes guests only with Posts.
    const takesGuests = assignments.moduleKeys.includes('posts');
    // An EVENT plan needs its event type and at least one duration to be on sale.
    const canSubmit = !isSaving && (!isEvent || (Boolean(assignments.eventTypeKey) && durations.isValid));

    // The code is an identifier the admin should not have to invent: it follows the
    // name until they deliberately type over it, and is fixed once the plan is saved.
    const code =
        savedPlan?.code ??
        codeOverride ??
        codeFromName(
            name,
            plans.map((plan) => plan.code),
        );

    // The plan as it would go on sale. Extensions are added to it afterwards.
    const draft: NoticePlan = {
        id: savedPlan?.id ?? 'new',
        name: name.trim(),
        eventTypeKey: assignments.eventTypeKey,
        ...visibilityFlags(visibility),
        priceCurrency: currency.trim(),
        moduleKeys: assignments.moduleKeys,
        initialOptions: durations.rows.flatMap((row) => {
            const priceAmountMinor = parseDurationPrice(row.price);
            return priceAmountMinor === null ? [] : [{ active: true, priceAmountMinor }];
        }),
        extensionOptions: [],
    };

    function handleNameChange(event: React.ChangeEvent<HTMLInputElement>) {
        setName(event.currentTarget.value);
    }

    // Clearing the field hands the code back to the name rather than pinning it empty.
    function handleCodeChange(event: React.ChangeEvent<HTMLInputElement>) {
        setCodeOverride(event.currentTarget.value.toUpperCase() || null);
    }

    function handleCurrencyChange(event: React.ChangeEvent<HTMLInputElement>) {
        setCurrency(event.currentTarget.value);
    }

    function resetForm() {
        formRef.current?.reset();
        setName('');
        setCodeOverride(null);
        setCurrency(startCurrency);
        setLimits(NEW_PLAN_LIMITS);
        setVisibility('LIVE');
        setIsGiftable(true);
        assignments.resetAssignments();
        durations.reset();
        reset();
    }

    function handleClose() {
        resetForm();
        onCloseAction();
    }

    async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!canSubmit) return;
        const saved = await save({
            formData: new FormData(event.currentTarget),
            visibility,
            eventTypeKey: assignments.eventTypeKey,
            sortOrder: nextSortOrder(plans),
            isGiftable,
            limits: planLimitValues(limits, takesGuests),
            moduleKeys: assignments.moduleKeys,
        });
        if (!saved) return;
        resetForm();
        onCreatedAction(draft.name);
    }

    return {
        formRef,
        isEvent,
        name,
        nameWarning,
        code,
        currency,
        limits,
        setLimits,
        takesGuests,
        visibility,
        setVisibility,
        isGiftable,
        setIsGiftable,
        assignments,
        durations,
        // Its notices name the plan, so they wait for a name.
        noticeLines: draft.name ? noticeLines(draft) : [],
        savedPlan,
        isSaving,
        error,
        canSubmit,
        handleNameChange,
        handleCodeChange,
        handleCurrencyChange,
        handleClose,
        handleSubmit,
    };
}
