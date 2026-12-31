'use client';

import { Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { EventTypePriceCells } from '@/components/admin/eventTypes/EventTypePriceCells';
import { EventTypeStatePill } from '@/components/admin/eventTypes/EventTypeStatePill';
import type { EventTypeRow } from '@/hooks/useEventTypesList';
import { useLocalizedEventTypeName } from '@/hooks/useLocalizedEventTypeName';
import { EVENT_TYPE_TABS, type EventTypesView } from '@/lib/adminEventTypesRouting';
import type { PriceTableResponseDto } from '@/lib/api/types';

export function EventTypesTableRow({
    row: { eventType, table, state, prices },
    onOpenAction,
    onRestoreAction,
}: {
    row: EventTypeRow;
    onOpenAction: (view: EventTypesView) => void;
    onRestoreAction: (table: PriceTableResponseDto) => void;
}) {
    const t = useTranslations('AdminPage.plans.priceTable');
    const name = useLocalizedEventTypeName()(eventType);

    function handleOpen() {
        onOpenAction({ key: eventType.eventTypeKey, tab: EVENT_TYPE_TABS[0] });
    }

    function handleRestore() {
        if (table) onRestoreAction(table);
    }

    return (
        <tr className="h-[58px] border-t border-border hover:bg-canvas/60 [&>td]:px-3">
            {/* Name. Its button covers the row, up to the last column */}
            <th scope="row" className="pl-5 text-left font-semibold">
                <span className="flex items-center gap-2.5">
                    <button type="button" onClick={handleOpen} className="min-h-10 text-left text-ink underline-offset-4 hover:underline">
                        {name}
                    </button>
                    {state === 'HIDDEN' && prices && <EventTypeStatePill state="HIDDEN" />}
                </span>
            </th>
            {/* Prices, or why there are none */}
            {table && prices && <EventTypePriceCells prices={prices} currency={table.currency} />}
            {!prices && (
                <td colSpan={5} className="sm:text-right">
                    {state && <EventTypeStatePill state={state} />}
                </td>
            )}
            {/* Restore old plans */}
            <td className="text-right">
                {table?.canRestore && (
                    <button
                        type="button"
                        onClick={handleRestore}
                        aria-label={`${t('restore')}: ${name}`}
                        title={t('restore')}
                        className="inline-flex size-10 items-center justify-center rounded-md text-ink-faint hover:bg-canvas hover:text-ink"
                    >
                        <Undo2 className="size-4" aria-hidden="true" />
                    </button>
                )}
            </td>
        </tr>
    );
}
