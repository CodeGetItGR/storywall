'use client';

import { useTranslations } from 'next-intl';

import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';

// Closing Edit prices with something typed asks first.
export function PriceTableDiscardModal({
    open,
    onDiscardAction,
    onKeepAction,
}: {
    open: boolean;
    onDiscardAction: () => void;
    onKeepAction: () => void;
}) {
    const t = useTranslations('AdminPage');

    return (
        <ConfirmActionModal
            open={open}
            title={t('qrCards.layout.discard.title')}
            body={t('plans.priceTable.discardBody')}
            confirmLabel={t('qrCards.layout.discard.confirm')}
            cancelLabel={t('qrCards.layout.discard.keep')}
            onCloseAction={onKeepAction}
            onConfirmAction={onDiscardAction}
        />
    );
}
