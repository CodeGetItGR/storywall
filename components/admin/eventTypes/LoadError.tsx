'use client';

import { useTranslations } from 'next-intl';

import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { QuietButton } from '@/components/admin/priceTable/PriceTableButtons';

export function LoadError({ error, onRetryAction }: { error: unknown; onRetryAction: () => void }) {
    const t = useTranslations('PageErrorState');

    return (
        <div className="flex flex-wrap items-center gap-3 py-4">
            <PlanRequestError error={error} />
            <QuietButton onClick={onRetryAction}>{t('retry')}</QuietButton>
        </div>
    );
}
