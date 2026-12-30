'use client';

import { useTranslations } from 'next-intl';
import type { ChangeEvent } from 'react';

import { adminInputClass } from '@/components/admin/AdminField';
import { PlanLimitField } from '@/components/admin/PlanLimitField';
import { STORAGE_UNITS, type StorageUnit } from '@/lib/adminPlanForm';
import type { LimitDraft, PlanLimitsDraft } from '@/lib/adminPlanLimits';

export function PlanLimitFields({
    limits,
    takesGuests,
    onChangeAction,
}: {
    limits: PlanLimitsDraft;
    // The plan has Posts. Without it an event has no guests to limit.
    takesGuests: boolean;
    onChangeAction: (next: PlanLimitsDraft) => void;
}) {
    const t = useTranslations('AdminPage.fields');
    const { storage, members } = limits;

    function handleStorageChange(next: LimitDraft) {
        onChangeAction({ members, storage: { ...next, unit: storage.unit } });
    }

    function handleUnitChange(event: ChangeEvent<HTMLSelectElement>) {
        onChangeAction({ members, storage: { ...storage, unit: event.currentTarget.value as StorageUnit } });
    }

    function handleMembersChange(next: LimitDraft) {
        onChangeAction({ storage, members: next });
    }

    return (
        <div className="grid gap-4 sm:grid-cols-2">
            {/* Storage */}
            <PlanLimitField label={t('storage')} limit={storage} min={0.01} onChangeAction={handleStorageChange}>
                <select aria-label={t('unit')} value={storage.unit} onChange={handleUnitChange} className={adminInputClass('w-20 shrink-0')}>
                    {STORAGE_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                            {unit}
                        </option>
                    ))}
                </select>
            </PlanLimitField>

            {/* Members */}
            {takesGuests && <PlanLimitField label={t('maxMembers')} limit={members} min={1} onChangeAction={handleMembersChange} />}
        </div>
    );
}
