'use client';

import type * as React from 'react';
import { useState } from 'react';

import { useCreateCoverageOption, useUpdateCoverageOption } from '@/hooks/useAdminCoverageOptions';
import { parseDurationMonths, parseDurationPrice } from '@/lib/adminPlanDurations';
import type { CoverageOptionResponseDto } from '@/lib/api/types';

type DurationRow = { rowId: string; months: string; price: string };

function makeRow(): DurationRow {
    return { rowId: Math.random().toString(36).slice(2), months: '', price: '' };
}

// The durations typed into the create-plan drawer. A new EVENT plan is not on
// sale until it has one, so the drawer requires at least one and creates them
// right after the plan itself.
export function usePlanCreateDurations() {
    const createOption = useCreateCoverageOption();
    const updateOption = useUpdateCoverageOption();
    const [rows, setRows] = useState<DurationRow[]>(() => [makeRow()]);
    // What each row became on the server, so a retry after a partial failure
    // doesn't send it twice (the second would be a 409 duplicate).
    const [created, setCreated] = useState<Record<string, CoverageOptionResponseDto>>({});

    const parsedMonths = rows.map((row) => parseDurationMonths(row.months));
    const filledMonths = parsedMonths.filter((months): months is number => months !== null);
    const hasDuplicateMonths = new Set(filledMonths).size !== filledMonths.length;
    const isValid =
        rows.length > 0 && !hasDuplicateMonths && rows.every((row, index) => parsedMonths[index] !== null && parseDurationPrice(row.price) !== null);

    function addRow() {
        setRows((current) => [...current, makeRow()]);
    }

    function removeRow(event: React.MouseEvent<HTMLButtonElement>) {
        const { rowId } = event.currentTarget.dataset;
        setRows((current) => (current.length > 1 ? current.filter((row) => row.rowId !== rowId) : current));
    }

    function updateRow(event: React.ChangeEvent<HTMLInputElement>) {
        const { rowId, field } = event.currentTarget.dataset;
        const { value } = event.currentTarget;
        if (field !== 'months' && field !== 'price') return;
        setRows((current) => current.map((row) => (row.rowId === rowId ? { ...row, [field]: value } : row)));
    }

    // Sequential so a failure stops at the row that failed and the order the
    // admin typed becomes the display order. A row that is already created only
    // sends a changed price: its months are fixed.
    async function saveAll(planTierId: string) {
        for (const [index, row] of rows.entries()) {
            const priceAmountMinor = parseDurationPrice(row.price) ?? 0;
            const saved = created[row.rowId];
            if (saved?.priceAmountMinor === priceAmountMinor) continue;
            const option = saved
                ? await updateOption.mutateAsync({ planTierId, optionId: saved.id, patch: { priceAmountMinor } })
                : await createOption.mutateAsync({
                      planTierId,
                      option: { kind: 'INITIAL', months: parseDurationMonths(row.months) ?? 0, priceAmountMinor, sortOrder: index },
                  });
            setCreated((current) => ({ ...current, [row.rowId]: option }));
        }
    }

    function reset() {
        setRows([makeRow()]);
        setCreated({});
        createOption.reset();
        updateOption.reset();
    }

    return {
        rows: rows.map((row) => ({ ...row, isCreated: row.rowId in created })),
        isValid,
        hasDuplicateMonths,
        isCreating: createOption.isPending || updateOption.isPending,
        error: createOption.error ?? updateOption.error,
        addRow,
        removeRow,
        updateRow,
        saveAll,
        reset,
    };
}

export type PlanCreateDurations = ReturnType<typeof usePlanCreateDurations>;
