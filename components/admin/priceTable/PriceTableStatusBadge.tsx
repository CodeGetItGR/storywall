'use client';

import { useTranslations } from 'next-intl';

import type { PriceTableRowStatus } from '@/lib/api/types';
import { cn } from '@/lib/utils';

const TONES: Record<PriceTableRowStatus, { pill: string; dot: string }> = {
    LIVE: { pill: 'bg-status-good-wash text-status-good', dot: 'bg-status-good' },
    NO_PRICE: { pill: 'bg-status-neutral-wash text-status-neutral', dot: 'bg-status-neutral' },
    OFF_SALE: { pill: 'bg-status-warn-wash text-status-warn', dot: 'bg-status-warn' },
};

export function PriceTableStatusBadge({ status }: { status: PriceTableRowStatus }) {
    const t = useTranslations('AdminPage.plans');
    const labels = { LIVE: t('status.LIVE'), NO_PRICE: t('noPrice'), OFF_SALE: t('priceTable.offSale') };

    return (
        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap', TONES[status].pill)}>
            <span className={cn('h-1.5 w-1.5 rounded-full', TONES[status].dot)} />
            {labels[status]}
        </span>
    );
}
