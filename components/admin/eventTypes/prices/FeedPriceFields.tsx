'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { PriceFieldTip } from '@/components/admin/eventTypes/PriceFieldTip';
import { PriceFormInput } from '@/components/admin/eventTypes/prices/PriceFormInput';
import type { PricesTabState } from '@/hooks/usePricesTab';

const wrong = (tab: PricesTabState, key: 'from' | 'first') => (tab.tips[key]?.isError ? tab.tips[key] : null);

// Social Feed's price as a rule: where it starts, what each step adds, and where it ends. On a phone the guests' column
// keeps room for four digits next to «καλεσμένοι».
export function FeedPriceFields({ tab }: { tab: PricesTabState }) {
    const t = useTranslations('AdminPage.eventTypesPage');
    const { stops } = tab.slider;
    const last = stops[stops.length - 1]?.guests ?? null;
    const endsEarly = last !== null && !tab.tips.to && tab.form.to.trim() !== '' && String(last) !== tab.form.to.trim();
    const feed = t('products.FEED');

    return (
        <div className="mt-3 grid grid-cols-[40px_minmax(124px,1fr)_86px] items-center gap-x-1.5 gap-y-2.5 text-sm text-ink sm:grid-cols-[52px_minmax(0,1fr)_132px] sm:gap-x-3">
            {/* First stop */}
            <span>{t('prices.from')}</span>
            <PriceFormInput field="from" label={t('prices.fields.from')} tab={tab} />
            <PriceFormInput field="first" label={feed} tab={tab} tipId={tab.tips.first?.isError ? undefined : 'price-tip-feed'} />
            <RowTips>
                <PriceFieldTip id="price-tip-from" tip={wrong(tab, 'from')} />
                <PriceFieldTip id="price-tip-first" tip={wrong(tab, 'first')} />
            </RowTips>
            {/* Each step */}
            <span>{t('prices.every')}</span>
            <PriceFormInput field="every" label={t('prices.fields.every')} tab={tab} />
            <PriceFormInput field="add" label={t('prices.fields.add')} tab={tab} />
            <RowTips>
                <PriceFieldTip id="price-tip-every" tip={tab.tips.every} />
                <PriceFieldTip id="price-tip-add" tip={tab.tips.add} />
            </RowTips>
            {/* Last stop */}
            <span>{t('prices.to')}</span>
            <PriceFormInput field="to" label={t('prices.fields.to')} tab={tab} />
            <span className="text-[13px] text-ink-muted">{endsEarly && t('prices.endsAt', { count: tab.text.count(last) })}</span>
            <RowTips>
                <PriceFieldTip id="price-tip-to" tip={tab.tips.to} />
            </RowTips>
        </div>
    );
}

function RowTips({ children }: { children: ReactNode }) {
    return <div className="col-span-2 col-start-2 -mt-1 empty:hidden">{children}</div>;
}
