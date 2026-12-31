'use client';

import { useTranslations } from 'next-intl';

import { ChangedPrice } from '@/components/admin/eventTypes/ChangedPrice';
import type { PriceTableText } from '@/hooks/usePriceTableText';
import { SHARED_PRICE_COLUMNS, type SharedPriceBlock, type SharedPriceRow } from '@/lib/sharedPriceForm';

// What the numbers do to each event type on sale.
export function SharedPricesResult({
    block,
    rows,
    text,
    eventTypeName,
}: {
    block: SharedPriceBlock;
    rows: SharedPriceRow[];
    text: PriceTableText;
    eventTypeName: (eventTypeKey: string) => string;
}) {
    const t = useTranslations('AdminPage');
    if (rows.length === 0) return null;

    return (
        <section className="min-w-0 rounded-xl bg-canvas px-5 py-4">
            <h3 className="font-bold text-ink">{t('eventTypesPage.shared.result')}</h3>
            <div className="mt-2 overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                    <thead>
                        <tr className="text-[13px] text-ink-muted [&>th]:py-2 [&>th]:font-medium">
                            <th scope="col" className="text-left">
                                {t('plans.coverage.eventTypeLabel')}
                            </th>
                            {SHARED_PRICE_COLUMNS[block].map(({ product }) => (
                                <th key={product} scope="col" className="pl-3 text-right">
                                    {text.productName(product)}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(({ eventType, cells }) => (
                            <tr key={eventType} className="border-t border-border">
                                <th scope="row" className="py-2.5 text-left font-medium text-ink">
                                    {eventTypeName(eventType)}
                                </th>
                                {cells.map(({ product, beforeMinor, afterMinor, isFrom }) => (
                                    <td key={product} className="py-2.5 pl-3 text-right">
                                        <ChangedPrice beforeMinor={beforeMinor} afterMinor={afterMinor} isFrom={isFrom} money={text.money} />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
