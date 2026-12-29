'use client';

import { useTranslations } from 'next-intl';

import { PlanLimitFields } from '@/components/admin/PlanLimitFields';
import type { PlanLimitsDraft } from '@/lib/adminPlanLimits';

export function PlanEditorLimitsSection({
    id,
    limits,
    takesGuests,
    onLimitsChangeAction,
}: {
    id: string;
    limits: PlanLimitsDraft;
    takesGuests: boolean;
    onLimitsChangeAction: (next: PlanLimitsDraft) => void;
}) {
    const t = useTranslations('AdminPage');

    return (
        <section id={id} className="scroll-mt-14 pt-6">
            {/* Limits */}
            <h4 className="mb-1 text-sm font-bold text-ink">{t('plans.sections.limits')}</h4>
            <p className="mb-4 max-w-2xl text-sm leading-6 text-ink-muted">{t('plans.sections.limitsHint')}</p>
            <PlanLimitFields limits={limits} takesGuests={takesGuests} onChangeAction={onLimitsChangeAction} />
        </section>
    );
}
