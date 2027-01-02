'use client';

import { useTranslations } from 'next-intl';

import { TabSaveBar } from '@/components/admin/eventTypes/TabSaveBar';
import { MainButton } from '@/components/admin/priceTable/PriceTableButtons';
import type { PricesTabState } from '@/hooks/usePricesTab';

// What saving does to the prices, and what stands in its way.
export function PricesSaveBar({ tab }: { tab: PricesTabState }) {
    const t = useTranslations('AdminPage');
    const { bar } = tab;
    if (!bar.isShown) {
        return (
            <p role="status" className="text-sm font-semibold text-status-good">
                {tab.isSaved && t('plans.priceTable.saved')}
            </p>
        );
    }

    return (
        <TabSaveBar
            summary={
                bar.count > 0
                    ? t(bar.isFirstSale ? 'eventTypesPage.prices.willGoOnSale' : 'eventTypesPage.prices.willChange', { count: bar.count })
                    : null
            }
            notices={bar.notices}
            problems={bar.problems}
            onCancelAction={bar.undo}
            isSaving={bar.isSaving}
        >
            <MainButton onClick={bar.save} disabled={!bar.canSave}>
                {t('plans.priceTable.putOnSale')}
            </MainButton>
        </TabSaveBar>
    );
}
