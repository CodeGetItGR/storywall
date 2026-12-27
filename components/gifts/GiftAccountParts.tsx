'use client';

import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { useCopyText } from '@/hooks/useCopyText';
import { formatIban } from '@/lib/giftAccount';
import { cn } from '@/lib/utils';

// The pieces of a gift account's bank details, on its own page and in the invitation.

type GiftFieldProps = { label: string; labelClassName?: string; children: ReactNode };

// A label over its value.
export function GiftField({ label, labelClassName, children }: GiftFieldProps) {
    return (
        <div>
            <p className={cn('text-xs font-semibold tracking-[0.16em] text-ink-faint uppercase', labelClassName)}>{label}</p>
            {children}
        </div>
    );
}

// Copies the IBAN and says so for a moment.
export function GiftCopyIbanButton({ iban, className }: { iban: string; className?: string }) {
    const t = useTranslations('GiftsPage');
    const { copied, copy } = useCopyText(formatIban(iban));

    return (
        <button
            type="button"
            onClick={copy}
            className={cn(
                'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-surface-muted px-4 text-sm font-semibold text-ink-muted transition-colors hover:bg-surface-muted/80',
                className,
            )}
        >
            {copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            {copied ? t('copied') : t('copyIban')}
        </button>
    );
}
