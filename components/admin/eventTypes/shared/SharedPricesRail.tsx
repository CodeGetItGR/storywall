'use client';

import { useTranslations } from 'next-intl';

import { SharedPriceCard } from '@/components/admin/eventTypes/shared/SharedPriceCard';
import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { SharedPricesDto } from '@/lib/api/types';
import type { SharedPriceBlock } from '@/lib/sharedPriceForm';

const DISCOUNTS = ['twoPercent', 'threePercent', 'withFeedPercent'] as const;

export function SharedPricesRail({ prices, onEditAction }: { prices: SharedPricesDto; onEditAction: (block: SharedPriceBlock) => void }) {
    const t = useTranslations('AdminPage.eventTypesPage');
    const text = usePriceTableText('EUR');

    return (
        <section className="order-first @6xl:order-none">
            <h2 className="font-bold text-ink">{t('same')}</h2>
            <p className="mt-0.5 mb-3 text-[13.5px] text-ink-muted">{t('sameHint')}</p>
            <div className="grid gap-3 sm:grid-cols-3 @6xl:grid-cols-1">
                {/* Wishbook */}
                <SharedPriceCard block="wishbook" onEditAction={onEditAction}>
                    <p className="font-mono text-xl font-semibold text-ink tabular-nums">{text.money(prices.wishbookAmountMinor)}</p>
                </SharedPriceCard>
                {/* Discounts */}
                <SharedPriceCard block="discounts" onEditAction={onEditAction}>
                    <dl className="space-y-1.5 text-sm">
                        {DISCOUNTS.map((key) => (
                            <div key={key} className="flex justify-between gap-3">
                                <dt className="text-ink">{t(`shared.fields.${key}`)}</dt>
                                <dd className="font-mono text-ink tabular-nums">−{prices[key]}%</dd>
                            </div>
                        ))}
                    </dl>
                </SharedPriceCard>
                {/* 12 more months */}
                <SharedPriceCard block="extension" onEditAction={onEditAction}>
                    <p className="flex items-baseline gap-2 text-[13px] text-ink-muted">
                        <span className="font-mono text-xl font-semibold text-ink tabular-nums">{prices.extensionPercent}%</span>
                        {t('shared.ofThePrice')}
                    </p>
                </SharedPriceCard>
            </div>
        </section>
    );
}
