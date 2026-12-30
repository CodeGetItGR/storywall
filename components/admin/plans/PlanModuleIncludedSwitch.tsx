'use client';

import { useTranslations } from 'next-intl';

import { AdminSwitch } from '@/components/admin/AdminSwitch';

export function PlanModuleIncludedSwitch({
    included,
    bringerName,
    onIncludedChangeAction,
}: {
    included: boolean;
    // The module on the plan that brings this one, which locks the switch. null: nothing does.
    bringerName: string | null;
    onIncludedChangeAction: (next: boolean) => void;
}) {
    const t = useTranslations('AdminPage.plans.grid.cell');

    return (
        <div className="mt-3">
            {/* Switch */}
            <div className="rounded-lg border border-border">
                <AdminSwitch
                    label={t('includedSwitch')}
                    checked={included}
                    disabled={bringerName !== null}
                    onCheckedChangeAction={onIncludedChangeAction}
                />
            </div>
            {/* What brings it */}
            {bringerName !== null && <p className="mt-1.5 text-xs text-ink-muted">{t('comesWith', { module: bringerName })}</p>}
        </div>
    );
}
