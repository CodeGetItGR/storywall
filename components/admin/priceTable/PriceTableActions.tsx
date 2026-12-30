'use client';

import { useTranslations } from 'next-intl';

import { MainButton, QuietButton } from '@/components/admin/priceTable/PriceTableButtons';
import type { PriceTablePaneState } from '@/hooks/usePriceTablePane';

export function PriceTableActions({ pane }: { pane: PriceTablePaneState }) {
    const t = useTranslations('AdminPage.plans.priceTable');

    return (
        <>
            {/* Only a table on sale can be copied */}
            {pane.table?.status === 'ON_SALE' && <QuietButton onClick={pane.openCopy}>{t('copy')}</QuietButton>}
            <MainButton onClick={pane.openEdit}>{t('edit')}</MainButton>
        </>
    );
}
