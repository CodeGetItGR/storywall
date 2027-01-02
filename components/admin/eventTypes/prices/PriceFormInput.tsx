'use client';

import { useTranslations } from 'next-intl';

import { PriceFieldInput } from '@/components/admin/eventTypes/PriceFieldInput';
import type { PricesTabState } from '@/hooks/usePricesTab';
import { PRICE_FORM_KINDS, type PriceFormKey } from '@/lib/priceForm';

// One field of the Prices tab. The packages it belongs to light up while it has the focus.
export function PriceFormInput({ field, label, tab, tipId }: { field: PriceFormKey; label: string; tab: PricesTabState; tipId?: string }) {
    const t = useTranslations('AdminPage.eventTypesPage.prices');
    const kind = PRICE_FORM_KINDS[field];
    const tip = tab.tips[field];

    function handleFocus() {
        tab.focus(field);
    }

    function handleBlur() {
        tab.focus(null);
    }

    function handleValue(value: string) {
        tab.change(field, value);
    }

    return (
        <PriceFieldInput
            label={label}
            unit={kind === 'money' ? '€' : kind === 'gb' ? 'GB' : t('guestsUnit')}
            inputMode={kind === 'guests' ? 'numeric' : 'decimal'}
            value={tab.form[field]}
            isWrong={tip?.isError ?? false}
            aria-describedby={tip ? (tipId ?? `price-tip-${field}`) : undefined}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onValueAction={handleValue}
        />
    );
}
