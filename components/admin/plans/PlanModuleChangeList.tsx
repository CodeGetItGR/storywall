'use client';

import { useLocale, useTranslations } from 'next-intl';

import type { PendingCellSave } from '@/hooks/usePlanModuleCellDraft';

// What a save of one cell changes: the module itself, the modules that come or go with it, the member limit and the settings.
export function PlanModuleChangeList({ pending, moduleLabel }: { pending: PendingCellSave; moduleLabel: (moduleKey: string) => { name: string } }) {
    const t = useTranslations('AdminPage');
    const locale = useLocale();

    const onOff = (key: string, isOn: boolean) => ({
        key,
        before: t(isOn ? 'plans.grid.cell.no' : 'plans.grid.cell.yes'),
        after: t(isOn ? 'plans.grid.cell.yes' : 'plans.grid.cell.no'),
    });
    const before = pending.planBefore.moduleKeys;
    const after = pending.planAfter.moduleKeys;
    // This module first, then the others.
    const changedKeys = [...new Set([...before, ...after])].filter((key) => before.includes(key) !== after.includes(key));
    const { maxMembers } = pending;
    // Unlimited is a change only for a plan that had a number.
    const showsMembers = maxMembers !== undefined && (maxMembers !== null || pending.planBefore.maxMembers !== null);
    const others = changedKeys.filter((key) => key !== pending.moduleKey);

    const rows: { key: string; before: string | null; after: string }[] = [
        ...(pending.includedBefore !== pending.includedAfter ? [onOff(t('plans.grid.cell.included'), pending.includedAfter)] : []),
        ...others.map((key) => onOff(moduleLabel(key).name, after.includes(key))),
        // A plan without Posts had no number that meant anything, so there is no value before.
        ...(showsMembers ? [{ key: t('fields.maxMembers'), before: null, after: maxMembers?.toLocaleString(locale) ?? t('unlimited') }] : []),
        ...pending.changes,
    ];

    return (
        <ul className="space-y-1.5 text-sm">
            {rows.map((row) => (
                <li key={row.key} className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold text-ink">{row.key}</span>
                    {row.before !== null && <span className="text-xs text-ink-faint line-through">{row.before}</span>}
                    <span className="text-xs text-ink">{row.after}</span>
                </li>
            ))}
        </ul>
    );
}
