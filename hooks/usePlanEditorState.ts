'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';

import { planChangeSummary, type PlanEditorControls, planPatchFromFormData, type UnlockDraft } from '@/lib/adminPlanEditor';
import { editedLimitValues, type PlanLimitsDraft, planLimitsOf } from '@/lib/adminPlanLimits';
import { type Visibility, visibilityOf } from '@/lib/adminVisibility';
import type { PlanTierResponseDto, PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';

type UsePlanEditorStateArgs = {
    plan: PlanTierResponseDto;
    modules: PlatformModuleResponseDto[];
    eventTypes: PlatformEventTypeResponseDto[];
    scope: 'ACCOUNT' | 'EVENT';
};

export function usePlanEditorState({ plan, modules, eventTypes, scope }: UsePlanEditorStateArgs) {
    const t = useTranslations('AdminPage');
    const formRef = useRef<HTMLFormElement>(null);
    const [visibility, setVisibility] = useState<Visibility>(visibilityOf(plan));
    const [isGiftable, setIsGiftable] = useState(plan.isGiftable);
    const [limits, setLimits] = useState<PlanLimitsDraft>(() => planLimitsOf(plan));
    // What the form held when it last changed. null: nothing to save.
    const [formData, setFormData] = useState<FormData | null>(null);
    const [unlockDraft, setUnlockDraft] = useState<UnlockDraft | null>(null);

    const isEvent = scope === 'EVENT';
    const orderedModules = useMemo(() => [...modules].sort((left, right) => left.sortOrder - right.sortOrder), [modules]);
    const orderedEventTypes = useMemo(() => [...eventTypes].sort((left, right) => left.sortOrder - right.sortOrder), [eventTypes]);

    const controls = useMemo<PlanEditorControls>(
        () => ({ visibility, isGiftable, limits: editedLimitValues(plan, limits) }),
        [isGiftable, limits, plan, visibility],
    );
    const planChangeCount = useMemo(
        () => (formData ? planChangeSummary(plan, planPatchFromFormData(plan, formData, controls), t).length : 0),
        [controls, formData, plan, t],
    );

    function handleFormChange() {
        if (formRef.current) setFormData(new FormData(formRef.current));
    }

    function handleVisibilityChange(next: Visibility) {
        setVisibility(next);
        handleFormChange();
    }

    function handleGiftableChange(next: boolean) {
        setIsGiftable(next);
        handleFormChange();
    }

    function handleLimitsChange(next: PlanLimitsDraft) {
        setLimits(next);
        handleFormChange();
    }

    function resetChanges() {
        setFormData(null);
    }

    return {
        formRef,
        visibility,
        setVisibility,
        isGiftable,
        limits,
        controls,
        resetChanges,
        unlockDraft,
        setUnlockDraft,
        orderedModules,
        orderedEventTypes,
        changeCount: planChangeCount,
        canSave: planChangeCount > 0,
        isEvent,
        handleFormChange,
        handleVisibilityChange,
        handleGiftableChange,
        handleLimitsChange,
    };
}
