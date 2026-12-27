'use client';

import { Pencil } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { GiftCopyIbanButton, GiftField } from '@/components/gifts/GiftAccountParts';
import type { EventGiftAccountResponseDto } from '@/lib/api/types';
import { formatIban } from '@/lib/giftAccount';

interface GiftAccountDetailsProps {
    account: EventGiftAccountResponseDto;
    onEditAction?: () => void;
}

export function GiftAccountDetails({ account, onEditAction }: GiftAccountDetailsProps) {
    const t = useTranslations('GiftsPage');
    const tAlt = useTranslations('ImageAlt');
    const note = account.note?.trim() || t('accountSubtitle');

    return (
        <div className="flex min-h-[calc(100dvh-9.25rem)] flex-col md:min-h-[calc(100dvh-4.25rem)]">
            {/* Hero */}
            <section className="flex flex-col items-center px-2 pt-4 text-center">
                <Image src="/icons/present.svg" alt={tAlt('gift')} width={80} height={80} preload className="h-20 w-20" unoptimized />
                <p className="mt-3 w-full text-base leading-6 whitespace-pre-line text-ink-muted">{note}</p>
            </section>

            {/* Bank details */}
            <section className="relative mt-3 border-t border-border/70 pt-4 pb-2 text-center">
                {onEditAction && (
                    <button
                        type="button"
                        onClick={onEditAction}
                        aria-label={t('edit')}
                        title={t('edit')}
                        className="absolute top-2 right-0 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                    >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                )}
                <div className="space-y-3">
                    <GiftField label={t('fields.bankName')}>
                        <p className="mt-1 text-xl leading-6 font-semibold text-ink">{account.bankName}</p>
                    </GiftField>
                    <GiftField label={t('fields.accountHolder')}>
                        <p className="mt-1 text-base leading-6 font-semibold text-ink">{account.accountHolder}</p>
                    </GiftField>
                    <GiftField label={t('fields.iban')} labelClassName="tracking-[0.12em]">
                        <p className="text-md mt-1.5 font-mono leading-7 font-semibold tracking-widest break-all text-ink">{formatIban(account.iban)}</p>
                    </GiftField>
                    <GiftCopyIbanButton iban={account.iban} />
                </div>
            </section>
        </div>
    );
}
