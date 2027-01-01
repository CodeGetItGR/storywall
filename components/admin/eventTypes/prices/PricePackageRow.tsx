'use client';

import { useTranslations } from 'next-intl';
import { Fragment } from 'react';

import { ChangedPrice } from '@/components/admin/eventTypes/ChangedPrice';
import type { PricesTabState } from '@/hooks/usePricesTab';
import { isInPackage, type PricePackage } from '@/lib/pricePackages';
import { cn } from '@/lib/utils';

export function PricePackageRow({ row, tab }: { row: PricePackage; tab: PricesTabState }) {
    const t = useTranslations('AdminPage.eventTypesPage');
    const { product, parts, sumMinor, percent, amountMinor } = row;
    const isLit = isInPackage(tab.focused, row);
    const before = tab.savedRows.find((saved) => saved.product === product)?.priceAmountMinor ?? null;
    const saves = sumMinor - amountMinor;

    return (
        <li
            className={cn(
                '-mx-3.5 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 rounded-lg px-3.5 py-3',
                isLit && 'bg-card shadow-[inset_3px_0_var(--color-primary)]',
            )}
        >
            <span className="text-[14.5px] font-semibold text-ink">{t(`products.${product}`)}</span>
            <ChangedPrice beforeMinor={before} afterMinor={amountMinor} money={tab.text.money} className="text-right text-[15px] font-semibold" />
            {/* How it comes out: its products, minus the discount */}
            <span className="text-[13px] text-ink-muted">
                {parts.map(({ part, amountMinor: own }, index) => (
                    <Fragment key={part}>
                        {index > 0 && ' + '}
                        <span className={cn(isLit && part === tab.focused && 'font-bold text-primary-dark')}>{tab.text.money(own)}</span>
                    </Fragment>
                ))}
                {` = ${tab.text.money(sumMinor)}, −${percent}%`}
            </span>
            {saves > 0 && <span className="text-right text-[13px] text-ink-muted">{t('saves', { amount: tab.text.money(saves) })}</span>}
        </li>
    );
}
