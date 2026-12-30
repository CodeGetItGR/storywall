'use client';

import { Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { PriceTableInput } from '@/components/admin/priceTable/PriceTableInput';
import { PriceTableRowFields } from '@/components/admin/priceTable/PriceTableRowFields';
import type { PriceTableEditorState } from '@/hooks/usePriceTableEditor';
import type { PriceTableText } from '@/hooks/usePriceTableText';
import { guestsFieldId, MAX_GUESTS, type PriceTableSizeDraft, SIZED_TABLE_PRODUCTS } from '@/lib/priceTableDraft';

// One size: its guests, typed once, and a row for each product sold in it.
export function PriceTableSizeFields({ size, editor, text }: { size: PriceTableSizeDraft; editor: PriceTableEditorState; text: PriceTableText }) {
    const t = useTranslations('AdminPage.plans');
    const tGuests = useTranslations('ManagePage.rsvpGuests');
    const guestsId = guestsFieldId(size.id);

    return (
        <section aria-label={size.guests.trim() ? `${tGuests('title')} ${size.guests}` : undefined} className="space-y-4 rounded-lg bg-canvas p-3.5">
            {/* Guests */}
            <div className="flex items-start justify-between gap-3">
                <PriceTableInput
                    id={guestsId}
                    label={tGuests('title')}
                    error={editor.shownErrors.includes(guestsId) ? t('grid.cell.invalidNumberRange', { min: 1, max: MAX_GUESTS }) : undefined}
                    inputMode="numeric"
                    value={size.guests}
                    data-size-id={size.id}
                    onChange={editor.handleGuestsChange}
                    onBlur={editor.handleFieldBlur}
                    className="w-40"
                />
                {editor.canRemoveSize && (
                    <button
                        type="button"
                        data-size-id={size.id}
                        onClick={editor.handleRemoveSize}
                        aria-label={`${t('duplicate.removeTarget')}: ${tGuests('title')} ${size.guests}`.trim()}
                        className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-ink-muted transition-colors hover:text-status-danger"
                    >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('duplicate.removeTarget')}
                    </button>
                )}
            </div>
            {/* Products sold in this size */}
            {SIZED_TABLE_PRODUCTS.map((product) => {
                const values = size.rows[product];
                return values && <PriceTableRowFields key={product} row={{ sizeId: size.id, product }} values={values} editor={editor} text={text} />;
            })}
        </section>
    );
}
