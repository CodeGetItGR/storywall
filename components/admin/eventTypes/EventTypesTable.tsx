'use client';

import { useTranslations } from 'next-intl';

import { EventTypesTableRow } from '@/components/admin/eventTypes/EventTypesTableRow';
import type { EventTypeRow } from '@/hooks/useEventTypesList';
import type { EventTypesView } from '@/lib/adminEventTypesRouting';
import type { PriceTableResponseDto } from '@/lib/api/types';

const COLUMNS = ['INVITATION', 'QR', 'WISHBOOK', 'FEED', 'ALL'] as const;

export function EventTypesTable({
    rows,
    onOpenAction,
    onRestoreAction,
}: {
    rows: EventTypeRow[];
    onOpenAction: (view: EventTypesView) => void;
    onRestoreAction: (table: PriceTableResponseDto) => void;
}) {
    const t = useTranslations('AdminPage');

    return (
        // relative: the hidden heading of the last column stays inside the scroller, so a phone's page isn't as wide as the table.
        <div className="relative overflow-x-auto rounded-xl bg-card">
            <table className="w-full min-w-[760px] border-collapse">
                <thead>
                    <tr className="text-[13px] text-ink-muted [&>th]:px-3 [&>th]:py-3 [&>th]:font-medium">
                        <th scope="col" className="pl-5! text-left">
                            {t('plans.coverage.eventTypeLabel')}
                        </th>
                        {COLUMNS.map((product) => (
                            <th key={product} scope="col" className="text-right">
                                {t(`eventTypesPage.products.${product}`)}
                            </th>
                        ))}
                        <th scope="col" className="w-12">
                            <span className="sr-only">{t('plans.priceTable.restore')}</span>
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <EventTypesTableRow
                            key={row.eventType.eventTypeKey}
                            row={row}
                            onOpenAction={onOpenAction}
                            onRestoreAction={onRestoreAction}
                        />
                    ))}
                </tbody>
            </table>
        </div>
    );
}
