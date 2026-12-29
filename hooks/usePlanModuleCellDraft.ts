'use client';

import { useInvalidate } from '@refinedev/core';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import { useSetPlanModules } from '@/hooks/useAdmin';
import { useConfigValueLabels } from '@/hooks/useConfigValueLabels';
import { useUpdatePlanModuleConfig } from '@/hooks/usePlanModuleConfigs';
import type { PartnerRole, PlanTierResponseDto } from '@/lib/api/types';
import { bringerOf } from '@/lib/includedModules';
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
};

export function usePlanModuleCellDraft({ cell, plan, onSavedAction }: { cell: EditableCell; plan: PlanTierResponseDto; onSavedAction: () => void }) {
    const t = useTranslations('AdminPage');
    const updateConfig = useUpdatePlanModuleConfig();
    const setPlanModules = useSetPlanModules();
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
    const changes = useMemo(() => readableConfigChanges(cell.moduleKey, cell.config, configAfter, labels), [cell.config, cell.moduleKey, configAfter, labels]);
    const includedChanged = included !== (cell.kind === 'included');
    const canSave = Object.keys(fieldErrors).length === 0 && (changes.length > 0 || includedChanged);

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
        setPending({
            includedBefore: cell.kind === 'included',
            includedAfter: included,
            configBefore: cell.config,
            configAfter,
            changes,
        });
    }, [canSave, cell.config, cell.kind, changes, configAfter, included]);

    const cancelSave = useCallback(() => setPending(null), []);

    const confirmSave = useCallback(async () => {
        if (!pending) return;
        if (pending.changes.length > 0) {
            await updateConfig.mutateAsync({ planId: plan.id, moduleKey: cell.moduleKey, input: { defaultConfig: pending.configAfter } });
        }
        if (pending.includedBefore !== pending.includedAfter) {
            const moduleKeys = pending.includedAfter ? [...plan.moduleKeys, cell.moduleKey] : plan.moduleKeys.filter((key) => key !== cell.moduleKey);
            await setPlanModules.mutateAsync({ planId: plan.id, moduleKeys });
        }
        // The grid reads plans from Refine's list, not the cache the mutations update.
        await invalidate({ resource: 'plan-tiers', dataProviderName: 'plan-tiers', invalidates: ['list'] });
        setPending(null);
        onSavedAction();
    }, [cell.moduleKey, invalidate, onSavedAction, pending, plan.id, plan.moduleKeys, setPlanModules, updateConfig]);

    return {
        fields,
        included,
        bringer,
        knownDraft,
        fieldErrors,
        canSave,
        pending,
        isSaving: updateConfig.isPending || setPlanModules.isPending,
        error: updateConfig.error ?? setPlanModules.error ?? null,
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
