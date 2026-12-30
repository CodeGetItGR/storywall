'use client';

import { useLocale, useTranslations } from 'next-intl';

import { PriceTableInput } from '@/components/admin/priceTable/PriceTableInput';
import type { PriceTableEditorState } from '@/hooks/usePriceTableEditor';
import type { PriceTableText } from '@/hooks/usePriceTableText';
import { PRICE_TABLE_FIELDS, type PriceTableRowDraft, type PriceTableRowRef, rowFieldId } from '@/lib/priceTableDraft';
import { hundredthsToTyped } from '@/lib/typedAmount';

// A product's storage and its two prices.
export function PriceTableRowFields({
    row,
    values,
    editor,
    text,
}: {
    row: PriceTableRowRef;
    values: PriceTableRowDraft;
    editor: PriceTableEditorState;
    text: PriceTableText;
}) {
    const t = useTranslations('AdminPage');
    const locale = useLocale();
    const labels = {
        storage: `${t('fields.storage')} (GB)`,
        price: `${t('fields.price')} (${editor.table.currency})`,
        extension: `${t('plans.priceTable.columns.extension')} (${editor.table.currency})`,
    };
    const invalidPrice = t('plans.priceTable.invalidPrice', { example: hundredthsToTyped(4_990, locale) });
    const messages = { storage: t('plans.grid.cell.invalidStorage'), price: invalidPrice, extension: invalidPrice };

    return (
        <fieldset className="min-w-0">
            <legend className="mb-1.5 text-sm font-semibold text-ink">{text.productName(row.product, null)}</legend>
            <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3">
                {PRICE_TABLE_FIELDS.map((field) => {
                    const id = rowFieldId(row, field);
                    return (
                        <PriceTableInput
                            key={field}
                            id={id}
                            label={labels[field]}
                            error={editor.shownErrors.includes(id) ? messages[field] : undefined}
                            inputMode="decimal"
                            value={values[field]}
                            data-size-id={row.sizeId ?? undefined}
                            data-product={row.product}
                            data-field={field}
                            onChange={editor.handleFieldChange}
                            onBlur={editor.handleFieldBlur}
                            className="self-start"
                        />
                    );
                })}
            </div>
        </fieldset>
    );
}
