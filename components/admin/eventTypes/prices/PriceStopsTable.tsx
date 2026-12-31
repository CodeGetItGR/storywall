'use client';

import { useTranslations } from 'next-intl';

import { ChangedPrice } from '@/components/admin/eventTypes/ChangedPrice';
import type { PricesTabState } from '@/hooks/usePricesTab';
import { isInStops } from '@/lib/pricePackages';
import { cn } from '@/lib/utils';

// Every stop of the guest slider: Social Feed alone, and all four together.
export function PriceStopsTable({ tab }: { tab: PricesTabState }) {
    const t = useTranslations('AdminPage.eventTypesPage');
    const { percent, stops } = tab.slider;
    if (stops.length === 0) return null;
    const saved = (product: 'FEED' | 'ALL', guests: number) =>
        tab.savedRows.find((row) => row.product === product && row.guests === guests)?.priceAmountMinor ?? null;

    return (
        <section
            className={cn('-mx-3.5 mt-2.5 rounded-lg px-3.5 py-3.5', isInStops(tab.focused) && 'bg-card shadow-[inset_3px_0_var(--color-primary)]')}
        >
            <h3 className="text-[14.5px] font-semibold text-ink">{percent === null ? t('products.FEED') : t('prices.allTitle', { percent })}</h3>
            <div className="mt-1.5 overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                    <thead>
                        <tr className="text-[13px] text-ink-muted [&>th]:py-1.5 [&>th]:font-medium [&>th+th]:pl-2.5 [&>th+th]:text-right">
                            <th scope="col" className="text-left">
                                {t('prices.guests')}
                            </th>
                            <th scope="col">{t('products.FEED')}</th>
                            {percent !== null && <th scope="col">{t('prices.addedUp')}</th>}
                            {percent !== null && <th scope="col">{t('products.ALL')}</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {stops.map(({ guests, feedMinor, sumMinor, allMinor }) => (
                            <tr key={guests} className="border-t border-border [&>td]:py-1.5 [&>td]:pl-2.5 [&>td]:text-right">
                                <th scope="row" className="py-1.5 text-left font-mono font-normal text-ink tabular-nums">
                                    {tab.text.count(guests)}
                                </th>
                                <td>
                                    <ChangedPrice beforeMinor={saved('FEED', guests)} afterMinor={feedMinor} money={tab.text.money} />
                                </td>
                                {percent !== null && <td className="font-mono text-ink-muted tabular-nums">{tab.text.money(sumMinor)}</td>}
                                {percent !== null && (
                                    <td>
                                        <ChangedPrice
                                            beforeMinor={saved('ALL', guests)}
                                            afterMinor={allMinor}
                                            money={tab.text.money}
                                            className="font-semibold"
                                        />
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
