'use client';

import { useInvalidate } from '@refinedev/core';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { type ChangeEvent, useCallback, useMemo, useState } from 'react';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { AdminField, adminInputClass } from '@/components/admin/AdminField';
import { AdminSection } from '@/components/admin/AdminSection';
import { PlanCreateNewForm } from '@/components/admin/PlanCreateNewForm';
import { useDuplicatePlanTier } from '@/hooks/useAdmin';
import { invalidatePublicConfig } from '@/hooks/useAppConfig';
import { useLocalizedText } from '@/hooks/useLocalizedText';
import { usePlanNameWarning } from '@/hooks/usePlanNameWarning';
import { codeFromName } from '@/lib/adminPlanForm';
import { adminErrorMessageKey, emptyToNull } from '@/lib/adminUtils';
import type { EventTypeConvention, PlanScope, PlanTierResponseDto, PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';

type CloneRow = {
    rowId: string;
    eventTypeKey: EventTypeConvention | '';
    name: string;
    description: string;
    codeOverride: string | null;
};

function makeCloneRow(): CloneRow {
    return { rowId: Math.random().toString(36).slice(2), eventTypeKey: '', name: '', description: '', codeOverride: null };
}

export function PlanCreateForm({
    open,
    onCloseAction,
    onCreatedAction,
    plans,
    eventTypes,
    modules,
    scope,
    sourcePlan,
    initialEventTypeKey,
}: {
    open: boolean;
    onCloseAction: () => void;
    onCreatedAction: (name: string) => void;
    plans: PlanTierResponseDto[];
    eventTypes: PlatformEventTypeResponseDto[];
    modules: PlatformModuleResponseDto[];
    scope: PlanScope;
    sourcePlan?: PlanTierResponseDto | null;
    initialEventTypeKey?: EventTypeConvention | null;
}) {
    return sourcePlan ? (
        <PlanDuplicateForm
            open={open}
            onCloseAction={onCloseAction}
            onCreatedAction={onCreatedAction}
            plans={plans}
            eventTypes={eventTypes}
            scope={scope}
            sourcePlan={sourcePlan}
        />
    ) : (
        <PlanCreateNewForm
            open={open}
            onCloseAction={onCloseAction}
            onCreatedAction={onCreatedAction}
            plans={plans}
            eventTypes={eventTypes}
            modules={modules}
            scope={scope}
            initialEventTypeKey={initialEventTypeKey ?? null}
        />
    );
}

function PlanDuplicateForm({
    open,
    onCloseAction,
    onCreatedAction,
    plans,
    eventTypes,
    scope,
    sourcePlan,
}: {
    open: boolean;
    onCloseAction: () => void;
    onCreatedAction: (name: string) => void;
    plans: PlanTierResponseDto[];
    eventTypes: PlatformEventTypeResponseDto[];
    scope: PlanScope;
    sourcePlan: PlanTierResponseDto;
}) {
    const t = useTranslations('AdminPage');
    const queryClient = useQueryClient();
    const invalidate = useInvalidate();
    const duplicatePlan = useDuplicatePlanTier();
    const [rows, setRows] = useState<CloneRow[]>([makeCloneRow()]);

    const orderedEventTypes = useMemo(() => [...eventTypes].sort((left, right) => left.sortOrder - right.sortOrder), [eventTypes]);
    const takenCodes = useMemo(() => plans.map((plan) => plan.code), [plans]);

    function resetForm() {
        setRows([makeCloneRow()]);
    }

    function handleClose() {
        resetForm();
        onCloseAction();
    }

    function addRow() {
        setRows((current) => [...current, makeCloneRow()]);
    }

    function removeRow(rowId: string) {
        setRows((current) => current.filter((row) => row.rowId !== rowId));
    }

    function updateRow(rowId: string, patch: Partial<CloneRow>) {
        setRows((current) => current.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row)));
    }

    // Every other row's chosen event type (and the source's own) is off the table for this row.
    function availableEventTypesFor(rowId: string) {
        const usedElsewhere = new Set(rows.filter((row) => row.rowId !== rowId).map((row) => row.eventTypeKey));
        return orderedEventTypes.filter(
            (eventType) => eventType.eventTypeKey !== sourcePlan.eventTypeKey && !usedElsewhere.has(eventType.eventTypeKey),
        );
    }

    function codeForRow(row: CloneRow) {
        if (row.codeOverride !== null) return row.codeOverride;
        const nameForCode = row.name.trim() || `${sourcePlan.name} ${row.eventTypeKey}`;
        return codeFromName(nameForCode, takenCodes);
    }

    const canSubmit = rows.length > 0 && rows.every((row) => row.eventTypeKey && codeForRow(row));

    async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!canSubmit) return;
        await duplicatePlan.mutateAsync({
            planId: sourcePlan.id,
            clones: rows.map((row) => ({
                eventTypeKey: row.eventTypeKey as EventTypeConvention,
                code: codeForRow(row),
                name: row.name.trim() || undefined,
                description: emptyToNull(row.description) ?? undefined,
            })),
        });
        invalidate({ resource: 'plan-tiers', dataProviderName: 'plan-tiers', invalidates: ['list'] });
        invalidatePublicConfig(queryClient);
        resetForm();
        onCreatedAction(sourcePlan.name);
    }

    return (
        <AdminDrawer
            open={open}
            onClose={handleClose}
            closeLabel={t('cancel')}
            title={t('plans.duplicate.title')}
            subtitle={t('plans.duplicate.subtitle', { plan: sourcePlan.name })}
            footer={
                <>
                    <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ink-muted">{scope}</span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="min-h-9 rounded-md border border-border px-3.5 text-sm font-semibold text-ink-muted"
                        >
                            {t('cancel')}
                        </button>
                        <button
                            type="submit"
                            form="plan-duplicate-form"
                            disabled={!canSubmit || duplicatePlan.isPending}
                            className="inline-flex min-h-9 items-center gap-2 rounded-md bg-ink px-3.5 text-sm font-semibold text-white disabled:opacity-50"
                        >
                            {duplicatePlan.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                            {t('plans.duplicate.submit')}
                        </button>
                    </div>
                </>
            }
        >
            <form id="plan-duplicate-form" onSubmit={handleSubmit} className="space-y-5">
                <AdminSection title={t('plans.duplicate.cloneTargetsTitle')} description={t('plans.duplicate.cloneTargetsHint')}>
                    <div className="space-y-4">
                        {rows.map((row) => (
                            <PlanCloneTargetRow
                                key={row.rowId}
                                row={row}
                                code={codeForRow(row)}
                                sourcePlan={sourcePlan}
                                eventTypeOptions={availableEventTypesFor(row.rowId)}
                                canRemove={rows.length > 1}
                                onUpdateAction={updateRow}
                                onRemoveAction={removeRow}
                            />
                        ))}
                    </div>
                    <button
                        type="button"
                        onClick={addRow}
                        className="mt-3 inline-flex min-h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-semibold text-ink-muted hover:text-ink"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        {t('plans.duplicate.addTarget')}
                    </button>
                </AdminSection>

                {duplicatePlan.error && <p className="text-sm text-status-danger">{t(`errors.${adminErrorMessageKey(duplicatePlan.error)}`)}</p>}
            </form>
        </AdminDrawer>
    );
}

function PlanCloneTargetRow({
    row,
    code,
    sourcePlan,
    eventTypeOptions,
    canRemove,
    onUpdateAction,
    onRemoveAction,
}: {
    row: CloneRow;
    code: string;
    sourcePlan: PlanTierResponseDto;
    eventTypeOptions: PlatformEventTypeResponseDto[];
    canRemove: boolean;
    onUpdateAction: (rowId: string, patch: Partial<CloneRow>) => void;
    onRemoveAction: (rowId: string) => void;
}) {
    const t = useTranslations('AdminPage');
    const localizedText = useLocalizedText();
    // A blank name keeps the source plan's name, so that is the one the card would show.
    const nameWarning = usePlanNameWarning(row.name.trim() || sourcePlan.name);

    const handleEventTypeChange = useCallback(
        (changeEvent: ChangeEvent<HTMLSelectElement>) =>
            onUpdateAction(row.rowId, { eventTypeKey: changeEvent.currentTarget.value as EventTypeConvention | '' }),
        [onUpdateAction, row.rowId],
    );
    const handleCodeChange = useCallback(
        (changeEvent: ChangeEvent<HTMLInputElement>) => onUpdateAction(row.rowId, { codeOverride: changeEvent.target.value.toUpperCase() }),
        [onUpdateAction, row.rowId],
    );
    const handleNameChange = useCallback(
        (changeEvent: ChangeEvent<HTMLInputElement>) => onUpdateAction(row.rowId, { name: changeEvent.target.value }),
        [onUpdateAction, row.rowId],
    );
    const handleDescriptionChange = useCallback(
        (changeEvent: ChangeEvent<HTMLInputElement>) => onUpdateAction(row.rowId, { description: changeEvent.target.value }),
        [onUpdateAction, row.rowId],
    );
    const handleRemove = useCallback(() => onRemoveAction(row.rowId), [onRemoveAction, row.rowId]);

    return (
        <div className="rounded-lg border border-border p-3">
            <div className="grid grid-cols-2 gap-2.5">
                <AdminField label={t('plans.tabs.eventTypes')} required className="col-span-2 sm:col-span-1">
                    <select required value={row.eventTypeKey} onChange={handleEventTypeChange} className={adminInputClass()}>
                        <option value="" disabled>
                            {t('planAvailability.selectType')}
                        </option>
                        {eventTypeOptions.map((eventType) => (
                            <option key={eventType.eventTypeKey} value={eventType.eventTypeKey} disabled={!eventType.isEnabled}>
                                {localizedText(eventType.name)}
                            </option>
                        ))}
                    </select>
                </AdminField>
                <AdminField label={t('fields.code')} required hint={t('fields.codeHint')} className="col-span-2 sm:col-span-1">
                    <input required value={code} onChange={handleCodeChange} spellCheck={false} className={adminInputClass('font-mono')} />
                </AdminField>
                <AdminField label={t('fields.name')} optional hint={nameWarning} hintTone="warn" className="col-span-2">
                    <input value={row.name} onChange={handleNameChange} placeholder={sourcePlan.name} maxLength={100} className={adminInputClass()} />
                </AdminField>
                <AdminField label={t('fields.description')} optional className="col-span-2">
                    <input
                        value={row.description}
                        onChange={handleDescriptionChange}
                        placeholder={sourcePlan.description ?? ''}
                        className={adminInputClass()}
                    />
                </AdminField>
            </div>
            {canRemove && (
                <button type="button" onClick={handleRemove} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-status-danger">
                    <Trash2 className="h-3.5 w-3.5" />
                    {t('plans.duplicate.removeTarget')}
                </button>
            )}
        </div>
    );
}

