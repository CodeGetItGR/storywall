'use client';

import { useTranslations } from 'next-intl';

import { PriceFieldInput } from '@/components/admin/eventTypes/PriceFieldInput';
import { PriceFieldTip } from '@/components/admin/eventTypes/PriceFieldTip';
import type { SharedPricesState } from '@/hooks/useSharedPrices';

export function SharedPriceField({
    field: { key, kind, value, tip },
    tipId,
    onChangeAction,
}: {
    field: SharedPricesState['fields'][number];
    tipId: string;
    onChangeAction: SharedPricesState['change'];
}) {
    const t = useTranslations('AdminPage.eventTypesPage.shared.fields');

    function handleValue(next: string) {
        onChangeAction(key, next);
    }

    return (
        <div>
            <p aria-hidden="true" className="mb-1 text-sm font-semibold text-ink">
                {t(key)}
            </p>
            <PriceFieldInput
                label={t(key)}
                unit={kind === 'money' ? '€' : '%'}
                inputMode={kind === 'money' ? 'decimal' : 'numeric'}
                value={value}
                isWrong={tip?.isError ?? false}
                aria-describedby={tip ? tipId : undefined}
                onValueAction={handleValue}
            />
            <PriceFieldTip id={tipId} tip={tip} className="mt-1.5" />
        </div>
    );
}
