'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { PriceFieldTip } from '@/components/admin/eventTypes/PriceFieldTip';
import { PriceFormInput } from '@/components/admin/eventTypes/prices/PriceFormInput';
import type { PricesTabState } from '@/hooks/usePricesTab';

// A product with one price.
export function PriceProduct({
    product,
    field,
    tab,
    children,
}: {
    product: 'INVITATION' | 'QR';
    field: 'invitation' | 'qr';
    tab: PricesTabState;
    children?: ReactNode;
}) {
    const t = useTranslations('AdminPage.eventTypesPage');

    return (
        <section className="py-4.5">
            <div className="grid grid-cols-[minmax(0,1fr)_132px] items-start gap-4">
                <div>
                    <h3 className="font-bold text-ink">{t(`products.${product}`)}</h3>
                    <p className="text-[13px] text-ink-muted">{t(`prices.about.${product}`)}</p>
                </div>
                <PriceFormInput field={field} label={t(`products.${product}`)} tab={tab} />
            </div>
            <PriceFieldTip id={`price-tip-${field}`} tip={tab.tips[field]} className="mt-1.5" />
            {children}
        </section>
    );
}
