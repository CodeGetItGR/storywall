'use client';

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ModuleNameInputs } from '@/components/admin/eventTypes/modules/ModuleNameInputs';
import type { ModuleNameChange, ModuleNameRow } from '@/hooks/useModuleNames';

const MORE_FIELDS = ['description', 'cardLabel'] as const;

export function ModuleNamesRow({ row, isLocked, onChangeAction }: { row: ModuleNameRow; isLocked: boolean; onChangeAction: ModuleNameChange }) {
    const t = useTranslations('AdminPage');
    const { draft, problem } = row;
    // Never hides what was typed in it, or what is wrong with it.
    const isMoreOpen = MORE_FIELDS.some((field) => problem?.field === field || row.source[field] !== null);

    return (
        <fieldset disabled={isLocked} className="py-3 first:pt-0">
            <legend className="sr-only">{row.usualName}</legend>
            {/* Name */}
            <div className="grid items-center gap-x-3 gap-y-1.5 sm:grid-cols-[150px_minmax(0,1fr)]">
                <p aria-hidden="true" className="text-sm font-semibold text-ink">
                    {row.usualName}
                </p>
                <ModuleNameInputs row={row} field="name" values={draft.name} onChangeAction={onChangeAction} />
            </div>
            {/* Description and short name */}
            <details open={isMoreOpen} className="group mt-1.5 sm:ml-[162px]">
                <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1 text-[13px] font-semibold text-ink-muted hover:text-ink [&::-webkit-details-marker]:hidden">
                    {t('eventTypesPage.modules.names.more')}
                    <ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="space-y-3 pt-1 pb-2">
                    {MORE_FIELDS.map((field) => (
                        <div key={field}>
                            <p aria-hidden="true" className="mb-1 text-[13px] text-ink-muted">
                                {t(`eventTypesPage.modules.names.${field}`)}
                            </p>
                            <ModuleNameInputs row={row} field={field} values={draft[field]} onChangeAction={onChangeAction} />
                        </div>
                    ))}
                </div>
            </details>
            {/* What stopped the save */}
            {problem && (
                <p role="alert" className="mt-1 text-[13px] font-medium text-status-danger sm:ml-[162px]">
                    {t(`errors.${problem.key}`)}
                </p>
            )}
        </fieldset>
    );
}
