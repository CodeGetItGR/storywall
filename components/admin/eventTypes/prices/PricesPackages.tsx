'use client';

import { useTranslations } from 'next-intl';

import { PricePackageRow } from '@/components/admin/eventTypes/prices/PricePackageRow';
import type { PricesTabState } from '@/hooks/usePricesTab';

// Every package without Social Feed, and how its price comes out.
export function PricesPackages({ tab }: { tab: PricesTabState }) {
    const t = useTranslations('AdminPage.eventTypesPage.prices');

    return (
        <section>
            <h2 className="text-sm font-bold text-ink">{t('together')}</h2>
            <p className="mb-3 text-[13px] text-ink-muted">{t('togetherHint')}</p>
            <ul className="space-y-0.5">
                {tab.packages.map((row) => (
                    <PricePackageRow key={row.product} row={row} tab={tab} />
                ))}
            </ul>
        </section>
    );
}
