'use client';

import { useTranslations } from 'next-intl';

import { PriceFieldTip } from '@/components/admin/eventTypes/PriceFieldTip';
import { FeedPriceFields } from '@/components/admin/eventTypes/prices/FeedPriceFields';
import { PhotoSpaceField } from '@/components/admin/eventTypes/prices/PhotoSpaceField';
import { PriceProduct } from '@/components/admin/eventTypes/prices/PriceProduct';
import { StartFromType } from '@/components/admin/eventTypes/prices/StartFromType';
import type { PricesTabState } from '@/hooks/usePricesTab';
import { usePriceSettings } from '@/hooks/usePriceTables';

// One part per product: what the host gets, what it costs, and the prices that work.
export function PricesFields({ tab }: { tab: PricesTabState }) {
    const t = useTranslations('AdminPage.eventTypesPage');
    const { data: settings } = usePriceSettings();

    return (
        <div className="divide-y divide-border px-6 py-1.5">
            {tab.canStartFrom && <StartFromType onStartAction={tab.startFrom} />}
            {/* Invitation */}
            <PriceProduct product="INVITATION" field="invitation" tab={tab} />
            {/* QR Photo Upload */}
            <PriceProduct product="QR" field="qr" tab={tab}>
                <PhotoSpaceField tab={tab} />
            </PriceProduct>
            {/* Wishbook, the same everywhere, so only shown */}
            <section className="py-4.5">
                <div className="grid grid-cols-[minmax(0,1fr)_132px] items-start gap-4">
                    <div>
                        <h3 className="font-bold text-ink">{t('products.WISHBOOK')}</h3>
                        <p className="text-[13px] text-ink-muted">{t('prices.about.WISHBOOK')}</p>
                    </div>
                    <p className="pt-2 pr-3 text-right font-mono text-sm text-ink tabular-nums">
                        {tab.text.money(settings?.prices.wishbookAmountMinor ?? null)}
                    </p>
                </div>
            </section>
            {/* Social Feed */}
            <section className="py-4.5">
                <h3 className="font-bold text-ink">{t('products.FEED')}</h3>
                <p className="text-[13px] text-ink-muted">{t('prices.about.FEED')}</p>
                <PriceFieldTip id="price-tip-feed" tip={tab.tips.first?.isError ? null : tab.tips.first} className="mt-1.5" />
                <FeedPriceFields tab={tab} />
            </section>
        </div>
    );
}
