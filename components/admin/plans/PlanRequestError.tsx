'use client';

import { useTranslations } from 'next-intl';

import { PlanProblemList } from '@/components/admin/plans/PlanProblemList';
import { usePlanProblemText } from '@/hooks/usePlanProblemText';
import { adminErrorMessageKey, adminServerDetail } from '@/lib/adminUtils';

// Why a plan request failed: the server's reasons when it gives them, the usual message otherwise.
export function PlanRequestError({ error, className }: { error: unknown; className?: string }) {
    const t = useTranslations('AdminPage');
    const { refusalLines } = usePlanProblemText();

    if (!error) return null;
    const reasons = refusalLines(error);

    return (
        <div role="alert" className={className}>
            <PlanProblemList lines={reasons.length > 0 ? reasons : [adminServerDetail(error) ?? t(`errors.${adminErrorMessageKey(error)}`)]} />
        </div>
    );
}
