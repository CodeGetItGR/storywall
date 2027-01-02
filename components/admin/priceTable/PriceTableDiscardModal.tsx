'use client';

import { useTranslations } from 'next-intl';

import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';

// Closing a drawer with something typed asks first.
export function PriceTableDiscardModal({
    open,
    body,
    onDiscardAction,
    onKeepAction,
}: {
    open: boolean;
    // What would be lost. Without it: the typed prices.
    body?: string;
    onDiscardAction: () => void;
    onKeepAction: () => void;
}) {
    const t = useTranslations('AdminPage');

    return (
        <ConfirmActionModal
            open={open}
            title={t('qrCards.layout.discard.title')}
            body={body ?? t('plans.priceTable.discardBody')}
            confirmLabel={t('qrCards.layout.discard.confirm')}
            cancelLabel={t('qrCards.layout.discard.keep')}
            onCloseAction={onKeepAction}
            onConfirmAction={onDiscardAction}
        />
    );
}
