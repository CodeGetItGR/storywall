'use client';

import { useTranslations } from 'next-intl';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { MainButton, QuietButton } from '@/components/admin/priceTable/PriceTableButtons';
import { PriceTableDiscardModal } from '@/components/admin/priceTable/PriceTableDiscardModal';
import { PriceTableFields } from '@/components/admin/priceTable/PriceTableFields';
import { PriceTableReview } from '@/components/admin/priceTable/PriceTableReview';
import { PriceTableStep } from '@/components/admin/priceTable/PriceTableStep';
import { useDiscardGuard } from '@/hooks/useDiscardGuard';
import { usePriceTableEditor } from '@/hooks/usePriceTableEditor';
import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { PriceTableResponseDto } from '@/lib/api/types';

const FORM_ID = 'price-table-form';

// Edit prices: the table as fields, then what saving it does, then Put on sale. Mounted anew each time it opens.
export function PriceTableDrawer({
    open,
    table,
    eventTypeName,
    onCloseAction,
    onClosedAction,
    onSavedAction,
}: {
    open: boolean;
    table: PriceTableResponseDto;
    eventTypeName: string;
    onCloseAction: () => void;
    onClosedAction: () => void;
    onSavedAction: (table: PriceTableResponseDto) => void;
}) {
    const t = useTranslations('AdminPage');
    const editor = usePriceTableEditor(table, onSavedAction);
    const text = usePriceTableText(editor.table.currency, editor.table.oldPlans);
    const { review } = editor;
    const title = review ? t('accounts.provision.review') : t('plans.priceTable.edit');
    const guard = useDiscardGuard(editor.hasChanges, onCloseAction);

    return (
        <AdminDrawer
            open={open}
            onClose={onCloseAction}
            onClosed={onClosedAction}
            closeLabel={t('cancel')}
            closeDisabled={editor.isBusy}
            canClose={guard.canClose}
            size="wide"
            title={title}
            subtitle={eventTypeName}
            footer={
                <>
                    <div>
                        {review && (
                            <QuietButton onClick={editor.goBack} disabled={editor.isBusy}>
                                {t('accounts.provision.back')}
                            </QuietButton>
                        )}
                        {!review && !editor.canReview && <p className="text-xs text-ink-muted">{t('plans.noPendingChanges')}</p>}
                    </div>
                    <div className="flex gap-2">
                        <QuietButton onClick={guard.close} disabled={editor.isBusy}>
                            {t('cancel')}
                        </QuietButton>
                        {/* Keys of their own, so the button isn't reused with the focus on it */}
                        {review ? (
                            <MainButton key="save" onClick={editor.handleSave} disabled={editor.isBusy || !editor.canSave}>
                                {t('plans.priceTable.putOnSale')}
                            </MainButton>
                        ) : (
                            <MainButton key="review" type="submit" form={FORM_ID} disabled={editor.isBusy || !editor.canReview}>
                                {t('accounts.provision.review')}
                            </MainButton>
                        )}
                    </div>
                </>
            }
        >
            <PriceTableStep title={title} step={review} error={editor.error} text={text}>
                {review ? (
                    /* Review */
                    <PriceTableReview review={review} text={text} />
                ) : (
                    /* Prices */
                    <form id={FORM_ID} onSubmit={editor.handleReview} noValidate>
                        <fieldset disabled={editor.isBusy} className="min-w-0">
                            <PriceTableFields editor={editor} text={text} />
                        </fieldset>
                    </form>
                )}
            </PriceTableStep>

            {/* Closing with changes */}
            <PriceTableDiscardModal open={guard.isAsking} onDiscardAction={guard.discard} onKeepAction={guard.keep} />
        </AdminDrawer>
    );
}
