'use client';

import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { PriceTableRowFields } from '@/components/admin/priceTable/PriceTableRowFields';
import { PriceTableSizeFields } from '@/components/admin/priceTable/PriceTableSizeFields';
import type { PriceTableEditorState } from '@/hooks/usePriceTableEditor';
import type { PriceTableText } from '@/hooks/usePriceTableText';
import { SINGLE_PRODUCTS } from '@/lib/priceTableDraft';

// The table as fields: the products without sizes, then each size.
export function PriceTableFields({ editor, text }: { editor: PriceTableEditorState; text: PriceTableText }) {
    const t = useTranslations('AdminPage.plans.priceTable');

    return (
        <div className="space-y-6">
            {/* Products without sizes */}
            <div className="space-y-5">
                {SINGLE_PRODUCTS.map((product) => {
                    const values = editor.draft.singles[product];
                    return (
                        values && <PriceTableRowFields key={product} row={{ sizeId: null, product }} values={values} editor={editor} text={text} />
                    );
                })}
            </div>

            {/* Sizes */}
            {editor.draft.sizes.length > 0 && (
                <div className="space-y-3">
                    {editor.draft.sizes.map((size) => (
                        <PriceTableSizeFields key={size.id} size={size} editor={editor} text={text} />
                    ))}
                    {editor.canAddSize && (
                        <button
                            type="button"
                            onClick={editor.handleAddSize}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            {t('addSize')}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
