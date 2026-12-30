'use client';

import { Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';

import { PriceTableStatusBadge } from '@/components/admin/priceTable/PriceTableStatusBadge';
import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { PriceTableResponseDto } from '@/lib/api/types';
import { priceTableGroups } from '@/lib/priceTableGroups';
import { cn } from '@/lib/utils';

// Tighter on phones, so the price shows before scrolling sideways.
const HEAD = 'px-1.5 py-2 font-bold sm:px-2.5';
const NUMBER = 'px-1.5 py-2 text-right font-mono whitespace-nowrap sm:px-2.5';

// What an event type sells: one line per product and size. Read-only.
export function PriceTable({
    table,
    onOpenPlanAction,
}: {
    table: PriceTableResponseDto;
    onOpenPlanAction: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
    const t = useTranslations('AdminPage');
    const tGuests = useTranslations('ManagePage.rsvpGuests');
    const text = usePriceTableText(table.currency);

    return (
        // relative keeps the sr-only label inside the scroller (see EventTypePlansTable)
        <div className="relative overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[580px] border-collapse text-[13px] sm:min-w-[640px]">
                <thead>
                    <tr className="border-b border-border text-left text-[10px] font-bold text-ink-faint sm:text-[11px] sm:tracking-wide sm:uppercase">
                        <th className="sticky left-0 z-10 bg-card px-2 py-2 font-bold sm:px-3">{t('plans.priceTable.columns.product')}</th>
                        <th className={cn(HEAD, 'text-right')}>{tGuests('title')}</th>
                        <th className={cn(HEAD, 'text-right')}>{t('plans.columns.storage')}</th>
                        <th className={cn(HEAD, 'text-right')}>{t('plans.columns.price')}</th>
                        <th className={cn(HEAD, 'text-right')}>{t('plans.priceTable.columns.extension')}</th>
                        <th className={HEAD}>{t('plans.columns.status')}</th>
                        <th className={cn(HEAD, 'text-right')}>{t('metrics.events')}</th>
                        <th className="px-2.5 py-2">
                            <span className="sr-only">{t('plans.sections.details')}</span>
                        </th>
                    </tr>
                </thead>
                {priceTableGroups(table.rows).map(({ product, rows }) => (
                    <tbody key={product} className="border-b border-border last:border-b-0">
                        {rows.map((row, index) => (
                            <tr key={row.guests ?? 'none'}>
                                {/* Named once for all its sizes */}
                                {index === 0 && (
                                    <th
                                        scope="rowgroup"
                                        rowSpan={rows.length}
                                        className="sticky left-0 z-10 max-w-36 bg-card px-2 py-2.5 text-left align-top font-semibold text-ink sm:max-w-none sm:px-3"
                                    >
                                        {text.productName(product, null)}
                                    </th>
                                )}
                                <td className={cn(NUMBER, 'text-ink-muted')}>{row.guests === null ? '—' : text.count(row.guests)}</td>
                                <td className={cn(NUMBER, 'text-ink-muted')}>{text.storage(row.storageBytes)}</td>
                                <td className={cn(NUMBER, 'text-ink')}>{text.money(row.priceAmountMinor)}</td>
                                <td className={cn(NUMBER, 'text-ink-muted')}>{text.money(row.extensionPriceAmountMinor)}</td>
                                <td className="px-2.5 py-2">
                                    <PriceTableStatusBadge status={row.status} />
                                </td>
                                <td className={cn(NUMBER, 'text-ink-muted')}>{text.count(row.paidEvents)}</td>
                                <td className="w-10 px-2.5 py-1 text-right">
                                    {/* A row that never went on sale has no plan to show */}
                                    {row.code && (
                                        <button
                                            type="button"
                                            data-plan-code={row.code}
                                            onClick={onOpenPlanAction}
                                            aria-label={`${t('plans.sections.details')}: ${text.productName(product, row.guests)}`}
                                            title={t('plans.sections.details')}
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-faint transition-colors hover:bg-canvas hover:text-ink"
                                        >
                                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                ))}
            </table>
        </div>
    );
}
