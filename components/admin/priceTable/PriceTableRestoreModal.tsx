'use client';

import { useTranslations } from 'next-intl';

import { PriceTableError } from '@/components/admin/priceTable/PriceTableError';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { usePriceTableRestore } from '@/hooks/usePriceTableRestore';
import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { PriceTableResponseDto } from '@/lib/api/types';

// Going back to the old plans. Names every plan that goes off sale.
export function PriceTableRestoreModal({ open, table, onCloseAction }: { open: boolean; table: PriceTableResponseDto; onCloseAction: () => void }) {
    const t = useTranslations('AdminPage');
    const text = usePriceTableText(table.currency, table.oldPlans);
    const restore = usePriceTableRestore(table, onCloseAction);
    const liveRows = table.rows.filter((row) => row.status === 'LIVE');

    return (
        <ConfirmActionModal
            open={open}
            onCloseAction={restore.close}
            title={t('plans.priceTable.restore')}
            body={
                <div className="space-y-3">
                    <p>{t('plans.priceTable.restoreBody')}</p>
                    {/* What goes off sale */}
                    {liveRows.length > 0 && (
                        <div>
                            <p className="font-semibold text-ink">{t('plans.priceTable.goesOffSale')}</p>
                            <ul className="mt-1 list-disc pl-4">
                                {liveRows.map((row) => (
                                    <li key={row.code}>{text.productName(row.product, row.guests)}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <PriceTableError error={restore.error} text={text} />
                </div>
            }
            cancelLabel={t('cancel')}
            confirmLabel={t('plans.priceTable.restore')}
            isConfirming={restore.isRestoring}
            confirmDisabled={!table.canRestore}
            onConfirmAction={restore.confirm}
        />
    );
}
