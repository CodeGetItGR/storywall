import { useTranslations } from 'next-intl';

import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import type { PendingPlanSave } from '@/lib/adminPlanEditor';

export function PlanSaveSummary({ pendingSave }: { pendingSave: PendingPlanSave | null }) {
    const t = useTranslations('AdminPage.plans.saveSummary');

    if (!pendingSave) return null;
    const hasChanges = pendingSave.changes.length > 0 || pendingSave.memberships.length > 0;

    if (!hasChanges) {
        return <p>{t('noChanges')}</p>;
    }

    return (
        <div className="space-y-4">
            <p>{t('review')}</p>

            {/* Warnings */}
            {pendingSave.warnings.map((warning) => (
                <p key={warning} role="alert" className="font-semibold text-status-warn">
                    {warning}
                </p>
            ))}

            {/* Notices */}
            <PlanNotices lines={pendingSave.notices} />

            {/* Fields */}
            {pendingSave.changes.length > 0 && (
                <div className="space-y-2">
                    <p className="text-[11px] font-bold tracking-wide text-ink uppercase">{t('fields')}</p>
                    <dl className="divide-y divide-border border-y border-border">
                        {pendingSave.changes.map((change) => (
                            <div key={change.label} className="grid gap-2 py-2 sm:grid-cols-[8rem_minmax(0,1fr)]">
                                <dt className="font-semibold text-ink">{change.label}</dt>
                                <dd className="min-w-0 text-ink-muted">
                                    <span className="break-words line-through decoration-ink-faint">{change.before}</span>
                                    <span className="px-2 text-ink-faint">{t('to')}</span>
                                    <span className="font-semibold break-words text-ink">{change.after}</span>
                                </dd>
                            </div>
                        ))}
                    </dl>
                </div>
            )}

            {/* Coverage */}
            {pendingSave.memberships.map((membership) => (
                <div key={membership.label} className="space-y-2">
                    <p className="text-[11px] font-bold tracking-wide text-ink uppercase">{membership.label}</p>
                    {membership.added.length > 0 && (
                        <p className="text-ink-muted">
                            <span className="font-semibold text-ink">{t('added')}</span> {membership.added.join(', ')}
                        </p>
                    )}
                    {membership.removed.length > 0 && (
                        <p className="text-ink-muted">
                            <span className="font-semibold text-ink">{t('removed')}</span> {membership.removed.join(', ')}
                        </p>
                    )}
                </div>
            ))}
        </div>
    );
}
