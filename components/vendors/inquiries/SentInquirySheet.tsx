'use client';

import { useLocale, useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import type { GuestOwnInquiryDto } from '@/lib/api/types';
import { formatInquiryDate } from '@/lib/inquiries';

// "Already sent": what the guest sent to a partner, read-only, with a way to withdraw it.
export function SentInquirySheet({
    name,
    inquiry,
    isLoading,
    loadError,
    withdrawError,
    onWithdrawAction,
    onCloseAction,
}: {
    name: string;
    inquiry: GuestOwnInquiryDto | null;
    isLoading: boolean;
    loadError: string | null;
    withdrawError: string | null;
    onWithdrawAction: () => void;
    onCloseAction: () => void;
}) {
    const t = useTranslations('Vendors.inquiry');
    const locale = useLocale();

    return (
        <Modal open onClose={onCloseAction} variant="sheet" size="sm" ariaLabel={t('sheetTitle', { name })} closeLabel={t('close')}>
            <Modal.Body className="px-5 pt-5 pb-6">
                {/* Header */}
                <h2 className="pr-8 text-base font-bold text-ink">{t('sheetTitle', { name })}</h2>

                {/* Loading */}
                {isLoading && (
                    <div aria-busy="true" className="mt-4 flex flex-col gap-3">
                        <div className="h-5 w-2/3 animate-pulse rounded bg-surface-muted" />
                        <div className="h-5 w-1/2 animate-pulse rounded bg-surface-muted" />
                        <div className="h-5 w-3/4 animate-pulse rounded bg-surface-muted" />
                    </div>
                )}

                {/* Load error */}
                {loadError && (
                    <p role="alert" className="mt-4 text-sm text-status-danger">
                        {loadError}
                    </p>
                )}

                {inquiry && (
                    <div className="mt-4 flex flex-col gap-5">
                        {/* Details */}
                        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                            <dt className="text-ink-muted">{t('date')}</dt>
                            <dd className="text-ink">{formatInquiryDate(locale, inquiry.eventDate)}</dd>
                            {inquiry.phone && (
                                <>
                                    <dt className="text-ink-muted">{t('phone')}</dt>
                                    <dd className="min-w-0 break-words text-ink">{inquiry.phone}</dd>
                                </>
                            )}
                            {inquiry.email && (
                                <>
                                    <dt className="text-ink-muted">{t('email')}</dt>
                                    <dd className="min-w-0 break-words text-ink">{inquiry.email}</dd>
                                </>
                            )}
                            {inquiry.note && (
                                <>
                                    <dt className="text-ink-muted">{t('note')}</dt>
                                    <dd className="min-w-0 whitespace-pre-line break-words text-ink">{inquiry.note}</dd>
                                </>
                            )}
                        </dl>

                        {/* Withdraw error */}
                        {withdrawError && (
                            <p role="alert" className="text-sm text-status-danger">
                                {withdrawError}
                            </p>
                        )}

                        {/* Footer */}
                        <Button type="button" size="lg" variant="outline" onClick={onWithdrawAction}>
                            {t('withdraw')}
                        </Button>
                    </div>
                )}
            </Modal.Body>
        </Modal>
    );
}
