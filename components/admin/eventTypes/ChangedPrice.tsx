'use client';

import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';

// A price as it will be, with today's crossed out next to it when they differ.
export function ChangedPrice({
    beforeMinor,
    afterMinor,
    isFrom = false,
    money,
    className,
}: {
    beforeMinor: number | null;
    // Null: not sold.
    afterMinor: number | null;
    isFrom?: boolean;
    money: (amountMinor: number | null) => string;
    className?: string;
}) {
    const t = useTranslations('AdminPage.plans.columns');
    const isChanged = beforeMinor !== null && beforeMinor !== afterMinor;
    const amount = money(afterMinor);

    return (
        <span className={cn('font-mono text-sm whitespace-nowrap tabular-nums', isChanged ? 'font-bold text-ink' : 'text-ink', className)}>
            {isChanged && <s className="mr-2 text-[13px] font-normal text-ink-faint">{money(beforeMinor)}</s>}
            {isFrom && afterMinor !== null ? t('fromPrice', { price: amount }) : amount}
        </span>
    );
}
