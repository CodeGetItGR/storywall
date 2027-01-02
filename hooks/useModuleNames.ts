'use client';

import { useState } from 'react';

import { useDiscardGuard } from '@/hooks/useDiscardGuard';
import { useEventTypeModuleMatrix, useUpdateEventTypeModule } from '@/hooks/useEventTypeModuleMatrix';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import { type AdminErrorMessageKey, adminErrorMessageKey } from '@/lib/adminUtils';
import { getModuleCopyErrorTarget } from '@/lib/api/errors';
import type { EventTypeConvention } from '@/lib/api/types';
import {
    isModuleCopyChanged,
    type ModuleCopyDraft,
    moduleCopyDraft,
    type ModuleCopyField,
    type ModuleCopyLocale,
    moduleCopyPatch,
} from '@/lib/planModules';

export type ModuleNameProblem = { key: AdminErrorMessageKey; field?: string; locale?: string };
export type ModuleNameChange = (moduleKey: string, field: ModuleCopyField, locale: ModuleCopyLocale, value: string) => void;

// Every module's name, description and short name on one event type, saved together. Each module is a request of its own,
// so one the server refuses keeps the drawer open on it, with those before it saved.
export function useModuleNames(eventTypeKey: EventTypeConvention, onCloseAction: () => void) {
    const { data, isPending, error, refetch } = useEventTypeModuleMatrix(eventTypeKey);
    const { mutateAsync } = useUpdateEventTypeModule();
    const usualCopy = useModuleCopy(null);
    // Only what was typed in.
    const [drafts, setDrafts] = useState<Record<string, ModuleCopyDraft>>({});
    const [problems, setProblems] = useState<Record<string, ModuleNameProblem>>({});
    const [isSaving, setIsSaving] = useState(false);

    const rows = [...(data ?? [])]
        .sort((left, right) => left.sortOrder - right.sortOrder)
        .map((source) => ({
            source,
            moduleKey: source.moduleKey as string,
            usualName: usualCopy(source.moduleKey).name,
            draft: drafts[source.moduleKey] ?? moduleCopyDraft(source),
            problem: problems[source.moduleKey] ?? null,
        }));
    const changed = rows.filter(({ source, draft }) => isModuleCopyChanged(source, draft));
    const guard = useDiscardGuard(changed.length > 0, onCloseAction);

    const change: ModuleNameChange = (moduleKey, field, locale, value) => {
        const row = rows.find((item) => item.moduleKey === moduleKey);
        if (!row) return;
        setDrafts((now) => {
            const draft = now[moduleKey] ?? row.draft;
            return { ...now, [moduleKey]: { ...draft, [field]: { ...draft[field], [locale]: value } } };
        });
        setProblems(({ [moduleKey]: _fixed, ...rest }) => rest);
    };

    async function save() {
        const patches = changed.map(({ moduleKey, draft }) => ({ moduleKey, result: moduleCopyPatch(draft) }));
        const incomplete = patches.flatMap(({ moduleKey, result }) =>
            'incomplete' in result ? [[moduleKey, { key: 'moduleCopyIncomplete', ...result.incomplete } satisfies ModuleNameProblem] as const] : [],
        );
        setProblems(Object.fromEntries(incomplete));
        if (incomplete.length > 0) return;
        setIsSaving(true);
        for (const { moduleKey, result } of patches) {
            if (!('patch' in result)) continue;
            try {
                await mutateAsync({ eventTypeKey, moduleKey, input: result.patch });
            } catch (failure) {
                setProblems({ [moduleKey]: { key: adminErrorMessageKey(failure), ...getModuleCopyErrorTarget(failure) } });
                setIsSaving(false);
                return;
            }
        }
        setIsSaving(false);
        onCloseAction();
    }

    return {
        rows,
        isLoading: isPending,
        loadError: error,
        retry: () => void refetch(),
        change,
        save,
        canSave: changed.length > 0 && !isSaving,
        isSaving,
        guard,
    };
}

export type ModuleNameRow = ReturnType<typeof useModuleNames>['rows'][number];
