'use client';

import { useMemo, useState } from 'react';

import { useConfigFieldErrors } from '@/hooks/useConfigFieldErrors';
import { useDiscardGuard } from '@/hooks/useDiscardGuard';
import { useEventTypeModuleMatrix, useUpdateEventTypeModule } from '@/hooks/useEventTypeModuleMatrix';
import type { EventTypeConvention, PartnerRole } from '@/lib/api/types';
import { knownConfigFields, knownDraftFromConfig, mergeConfigDraft, splitConfig, toggleTypeDraft } from '@/lib/planModuleConfig';

const VENDORS = 'vendors';
const FIELDS = knownConfigFields(VENDORS);
// Every number here is required, so none can be unlimited.
const NO_KEYS: string[] = [];

// How many vendors, which kinds and for how long, on every event of the type that has the module.
export function useVendorSettings(eventTypeKey: EventTypeConvention, onCloseAction: () => void) {
    const matrix = useEventTypeModuleMatrix(eventTypeKey);
    const update = useUpdateEventTypeModule();
    const fieldErrors = useConfigFieldErrors();
    const [draft, setDraft] = useState<Record<string, string> | null>(null);

    const saved = matrix.data?.find((row) => row.moduleKey === VENDORS)?.defaultConfig ?? null;
    const savedDraft = useMemo(() => (saved ? knownDraftFromConfig(VENDORS, saved) : null), [saved]);
    const typed = draft ?? savedDraft;
    const errors = typed ? fieldErrors(FIELDS, typed, NO_KEYS) : {};
    const isChanged = typed !== null && savedDraft !== null && FIELDS.some(({ key }) => typed[key] !== savedDraft[key]);
    const guard = useDiscardGuard(isChanged, onCloseAction);

    function change(key: string, value: string) {
        update.reset();
        if (typed) setDraft({ ...typed, [key]: value });
    }

    function changeType(key: string, role: PartnerRole, checked: boolean) {
        change(key, toggleTypeDraft(typed?.[key] ?? '', role, checked));
    }

    function save() {
        if (!saved || !typed) return;
        // Settings without a field here are sent back as they are.
        const defaultConfig = mergeConfigDraft(VENDORS, typed, splitConfig(VENDORS, saved).unknown, saved);
        update.mutate({ eventTypeKey, moduleKey: VENDORS, input: { defaultConfig } }, { onSuccess: onCloseAction });
    }

    return {
        fields: FIELDS,
        typed,
        errors,
        change,
        changeType,
        save,
        canSave: isChanged && Object.keys(errors).length === 0 && !update.isPending,
        isSaving: update.isPending,
        isLoading: matrix.isPending,
        loadError: matrix.error,
        retry: () => void matrix.refetch(),
        saveError: update.error,
        guard,
    };
}
