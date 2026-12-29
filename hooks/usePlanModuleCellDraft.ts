'use client';

import { useInvalidate } from '@refinedev/core';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import { useSetPlanModules, useUpdatePlanTier } from '@/hooks/useAdmin';
import { useConfigValueLabels } from '@/hooks/useConfigValueLabels';
import { useUpdatePlanModuleConfig } from '@/hooks/usePlanModuleConfigs';
import { type LimitDraft, membersValue, NEW_PLAN_LIMITS, planLimitsOf } from '@/lib/adminPlanLimits';
import type { ModuleKey, PartnerRole, PlanTierResponseDto } from '@/lib/api/types';
import { bringerOf, storedModules } from '@/lib/includedModules';
import {
    type ConfigChange,
    type ConfigObject,
    isValidNumberDraft,
    knownConfigFields,
    knownDraftFromConfig,
    limitedKeysFromDraft,
    lockedOnKeys,
    mergeConfigDraft,
    readableConfigChanges,
    splitConfig,
    toggleTypeDraft,
} from '@/lib/planModuleConfig';
import type { PlanModuleCell } from '@/lib/planModuleGrid';

export type EditableCell = Extract<PlanModuleCell, { kind: 'included' | 'excluded' }>;

export type PendingCellSave = {
    includedBefore: boolean;
    includedAfter: boolean;
    configBefore: ConfigObject;
    configAfter: ConfigObject;
    changes: ConfigChange[];
    // The cell's module, and what the save asks all the plan's modules to be.
    moduleKey: ModuleKey;
    moduleKeys: ModuleKey[];
    // The member limit picked: a number, null for unlimited, undefined when none was asked for.
    maxMembers: number | null | undefined;
    // The plan as it is and as the save would leave it, with this module's settings.
    planBefore: PlanTierResponseDto;
    planAfter: PlanTierResponseDto;
};

export function usePlanModuleCellDraft({ cell, plan, onSavedAction }: { cell: EditableCell; plan: PlanTierResponseDto; onSavedAction: () => void }) {
    const t = useTranslations('AdminPage');
    const updateConfig = useUpdatePlanModuleConfig();
    const setPlanModules = useSetPlanModules();
    const updatePlan = useUpdatePlanTier();
    const invalidate = useInvalidate();
    const labels = useConfigValueLabels();

    const initialSplit = useMemo(() => splitConfig(cell.moduleKey, cell.config), [cell.config, cell.moduleKey]);
    // On and locked while another module on the plan brings it. The server keeps it on the plan either way.
    const bringer = useMemo(() => bringerOf(cell.moduleKey, plan.moduleKeys), [cell.moduleKey, plan.moduleKeys]);
    const [picked, setPicked] = useState(cell.kind === 'included');
    const included = bringer !== null || picked;
    const [knownDraft, setKnownDraft] = useState<Record<string, string>>(() => knownDraftFromConfig(cell.moduleKey, cell.config));
    const [limitedKeys, setLimitedKeys] = useState<string[]>(() =>
        limitedKeysFromDraft(cell.moduleKey, knownDraftFromConfig(cell.moduleKey, cell.config)),
    );
    const [pending, setPending] = useState<PendingCellSave | null>(null);

    const fields = useMemo(() => knownConfigFields(cell.moduleKey), [cell.moduleKey]);

    const fieldErrors = useMemo(() => {
        const errors: Record<string, string> = {};
        for (const field of fields) {
            if (field.type !== 'number') continue;
            // Unlimited counts have no number to check; "Up to" and required fields need a valid one.
            if (!field.required && !limitedKeys.includes(field.key)) continue;
            if (!isValidNumberDraft(field, knownDraft[field.key] ?? '')) {
                errors[field.key] = field.storage
                    ? t('plans.grid.cell.invalidStorage')
                    : field.max === undefined
                      ? t('plans.grid.cell.invalidNumber', { min: field.min ?? 0 })
                      : t('plans.grid.cell.invalidNumberRange', { min: field.min ?? 0, max: field.max });
            }
        }
        return errors;
    }, [fields, knownDraft, limitedKeys, t]);

    // Keys without a control here are sent back as they are.
    const configAfter = useMemo(
        () => mergeConfigDraft(cell.moduleKey, knownDraft, initialSplit.unknown, cell.config),
        [cell.config, cell.moduleKey, initialSplit.unknown, knownDraft],
    );
    const changes = useMemo(
        () => readableConfigChanges(cell.moduleKey, cell.config, configAfter, labels),
        [cell.config, cell.moduleKey, configAfter, labels],
    );
    // From the plan, not the cell: a save that failed halfway may have put the module on or taken it off already.
    const wasIncluded = plan.moduleKeys.some((key) => key === cell.moduleKey);
    const includedChanged = included !== wasIncluded;

    // Posts opens the plan to guests, so its member limit is asked for. A number saved while the plan took none starts filled in.
    const [membersDraft, setMembersDraft] = useState<LimitDraft>(() => (plan.maxMembers ? planLimitsOf(plan).members : NEW_PLAN_LIMITS.members));
    const members = cell.moduleKey === 'posts' && included && includedChanged ? membersDraft : null;
    const maxMembers = members ? membersValue(members) : undefined;
    const isMissingMembers = members !== null && maxMembers === undefined;
    const canSave = Object.keys(fieldErrors).length === 0 && !isMissingMembers && (changes.length > 0 || includedChanged);

    const handleLimitModeChange = useCallback(
        (key: string, limited: boolean) => {
            const field = fields.find((item) => item.key === key);
            const min = field?.type === 'number' ? (field.min ?? 0) : 0;
            setLimitedKeys((current) => (limited ? [...new Set([...current, key])] : current.filter((item) => item !== key)));
            setKnownDraft((current) => ({ ...current, [key]: limited ? current[key] || String(Math.max(min, 1)) : '' }));
        },
        [fields],
    );
    const handleLimitValueChange = useCallback((key: string, value: string) => setKnownDraft((current) => ({ ...current, [key]: value })), []);
    // An untouched switch for a missing key stays missing on save; a touched one writes true or false.
    const handleSwitchChange = useCallback(
        (key: string, checked: boolean) => setKnownDraft((current) => ({ ...current, [key]: String(checked) })),
        [],
    );
    const handleTypeChange = useCallback(
        (key: string, role: PartnerRole, checked: boolean) =>
            setKnownDraft((current) => ({ ...current, [key]: toggleTypeDraft(current[key] ?? '', role, checked) })),
        [],
    );
    const handleIncludedChange = useCallback((next: boolean) => setPicked(next), []);

    const resetToSeed = useCallback(() => {
        const seedDraft = knownDraftFromConfig(cell.moduleKey, cell.seedConfig);
        setKnownDraft(seedDraft);
        setLimitedKeys(limitedKeysFromDraft(cell.moduleKey, seedDraft));
    }, [cell.moduleKey, cell.seedConfig]);

    const requestSave = useCallback(() => {
        if (!canSave) return;
        updatePlan.reset();
        setPlanModules.reset();
        updateConfig.reset();
        const moduleKeys = included ? [...new Set([...plan.moduleKeys, cell.moduleKey])] : plan.moduleKeys.filter((key) => key !== cell.moduleKey);
        setPending({
            includedBefore: wasIncluded,
            includedAfter: included,
            configBefore: cell.config,
            configAfter,
            changes,
            moduleKey: cell.moduleKey,
            moduleKeys,
            maxMembers,
            planBefore: { ...plan, moduleConfigs: { [cell.moduleKey]: cell.config } },
            planAfter: {
                ...plan,
                maxMembers: maxMembers === undefined ? plan.maxMembers : maxMembers,
                // The plan's modules are sent, and filled in by the server, only when this one goes on or off.
                moduleKeys: includedChanged ? storedModules(plan.moduleKeys, moduleKeys) : plan.moduleKeys,
                moduleConfigs: { [cell.moduleKey]: configAfter },
            },
        });
    }, [
        canSave,
        cell.config,
        cell.moduleKey,
        changes,
        configAfter,
        included,
        includedChanged,
        maxMembers,
        plan,
        setPlanModules,
        updateConfig,
        updatePlan,
        wasIncluded,
    ]);

    const cancelSave = useCallback(() => setPending(null), []);

    const confirmSave = useCallback(async () => {
        if (!pending) return;
        let isRefused = false;
        try {
            // The member limit goes first: without Posts it means nothing, so refused modules leave nothing half saved.
            const { maxMembers: limit } = pending;
            if (limit !== undefined && limit !== plan.maxMembers) {
                await updatePlan.mutateAsync({ id: plan.id, input: limit === null ? { clearMaxMembers: true } : { maxMembers: limit } });
            }
            if (pending.includedBefore !== pending.includedAfter) {
                await setPlanModules.mutateAsync({ planId: plan.id, moduleKeys: pending.moduleKeys });
            }
            if (pending.changes.length > 0) {
                await updateConfig.mutateAsync({ planId: plan.id, moduleKey: cell.moduleKey, input: { defaultConfig: pending.configAfter } });
            }
        } catch {
            isRefused = true;
        }
        // The grid reads plans from Refine's list, not the cache the mutations update. What went before a refusal is saved too.
        await invalidate({ resource: 'plan-tiers', dataProviderName: 'plan-tiers', invalidates: ['list'] });
        // The confirmation stays open and says why.
        if (isRefused) return;
        setPending(null);
        onSavedAction();
    }, [cell.moduleKey, invalidate, onSavedAction, pending, plan.id, plan.maxMembers, setPlanModules, updateConfig, updatePlan]);

    return {
        fields,
        included,
        bringer,
        knownDraft,
        fieldErrors,
        canSave,
        pending,
        isSaving: updatePlan.isPending || setPlanModules.isPending || updateConfig.isPending,
        error: updatePlan.error ?? setPlanModules.error ?? updateConfig.error ?? null,
        // The Members limit to ask for, null when there is nothing to ask.
        members,
        handleMembersChange: setMembersDraft,
        limitedKeys,
        lockedOnKeys: lockedOnKeys(cell.moduleKey, plan.moduleKeys),
        handleLimitModeChange,
        handleLimitValueChange,
        handleSwitchChange,
        handleTypeChange,
        handleIncludedChange,
        resetToSeed,
        requestSave,
        cancelSave,
        confirmSave,
    };
}
