'use client';

import { useTranslations } from 'next-intl';

import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { SentInquirySheet } from '@/components/vendors/inquiries/SentInquirySheet';
import type { useOwnInquiry } from '@/hooks/useOwnInquiry';

// The sent sheet wired to useOwnInquiry. The confirmation takes its place so the two never stack.
export function SentInquirySheetFor({ own }: { own: ReturnType<typeof useOwnInquiry> }) {
    const t = useTranslations('Vendors.inquiry');
    if (!own.target) return null;

    if (own.confirming) {
        return (
            <ConfirmActionModal
                open
                variant="sheet"
                title={t('withdrawTitle')}
                body={t('withdrawBody')}
                confirmLabel={own.isWithdrawing ? t('withdrawing') : t('withdrawConfirm')}
                cancelLabel={t('keep')}
                isConfirming={own.isWithdrawing}
                onCloseAction={own.keep}
                onConfirmAction={own.withdraw}
            />
        );
    }

    return (
        <SentInquirySheet
            name={own.target.name}
            inquiry={own.inquiry}
            isLoading={own.isLoading}
            loadError={own.loadError}
            withdrawError={own.withdrawError}
            onWithdrawAction={own.askToWithdraw}
            onCloseAction={own.close}
        />
    );
}
