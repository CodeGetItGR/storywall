'use client';

import { useTranslations } from 'next-intl';

import { PriceFieldTip } from '@/components/admin/eventTypes/PriceFieldTip';
import { PriceFormInput } from '@/components/admin/eventTypes/prices/PriceFormInput';
import { useAppMediaConfig } from '@/hooks/useAppConfig';
import type { PricesTabState } from '@/hooks/usePricesTab';
import { gbToBytes } from '@/lib/adminEvents';
import { mediaEstimate } from '@/lib/planComparison';

export function PhotoSpaceField({ tab }: { tab: PricesTabState }) {
    const t = useTranslations('AdminPage.eventTypesPage.prices');
    const media = useAppMediaConfig();
    const bytes = gbToBytes(tab.form.storage);
    const fits = media && bytes ? mediaEstimate(bytes, media) : null;

    return (
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_132px] items-center gap-4">
            <div>
                <p className="text-sm text-ink">{t('photoSpace')}</p>
                {/* What fits in it, or what is wrong with it */}
                {tab.tips.storage ? (
                    <PriceFieldTip id="price-tip-storage" tip={tab.tips.storage} />
                ) : (
                    fits && <p className="text-[13px] text-ink-muted">{t('fits', { photos: fits.images, videos: fits.videos })}</p>
                )}
            </div>
            <PriceFormInput field="storage" label={t('photoSpace')} tab={tab} />
        </div>
    );
}
