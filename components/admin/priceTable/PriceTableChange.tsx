'use client';

import { ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { PriceTableText } from '@/hooks/usePriceTableText';
import type { PriceTableChangeDto } from '@/lib/api/types';

// A plan that stays on sale: what it had and what it gets. Only what differs is listed.
export function PriceTableChange({ change, text }: { change: PriceTableChangeDto; text: PriceTableText }) {
    const t = useTranslations('AdminPage');
    const { before, after } = change;
    const storageChanges = before.storageBytes !== after.storageBytes;
    const values = [
        { label: t('fields.price'), from: text.money(before.priceAmountMinor), to: text.money(after.priceAmountMinor) },
        {
            label: t('plans.priceTable.columns.extension'),
            from: text.money(before.extensionPriceAmountMinor),
            to: text.money(after.extensionPriceAmountMinor),
        },
        { label: t('fields.storage'), from: text.storage(before.storageBytes), to: text.storage(after.storageBytes) },
    ].filter(({ from, to }) => from !== to);

    return (
        <li className="text-sm">
            <p className="text-ink">{text.productName(change.product, change.guests)}</p>
            <dl className="mt-0.5 space-y-0.5">
                {values.map(({ label, from, to }) => (
                    <div key={label} className="flex items-baseline justify-between gap-3">
                        <dt className="text-xs text-ink-muted">{label}</dt>
                        <dd className="flex items-center gap-1.5 font-mono text-ink">
                            <span className="text-ink-muted">{from}</span>
                            <ArrowRight className="h-3 w-3 text-ink-faint" aria-hidden="true" />
                            <span>{to}</span>
                        </dd>
                    </div>
                ))}
            </dl>
            {/* A plan's storage is also that of the events already paid on it */}
            {storageChanges && change.paidEvents > 0 && (
                <p className="mt-1 text-xs text-status-warn">{t('plans.notices.paidEvents', { count: change.paidEvents })}</p>
            )}
        </li>
    );
}
