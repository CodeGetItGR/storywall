'use client';

import { useTranslations } from 'next-intl';

import type { SaveToAccount } from '@/hooks/useSaveToAccount';
import { cn } from '@/lib/utils';

// Keeps the invitation on an account, without paying.
export function VisitorSaveLink({ save, waiting, className }: SaveToAccount & { className?: string }) {
    const t = useTranslations('InvitationTrial');
    return (
        <button
            type="button"
            onClick={save}
            disabled={waiting}
            aria-busy={waiting}
            className={cn('min-h-11 rounded-md px-2 font-semibold text-ink underline underline-offset-4 focus-ring disabled:opacity-60', className)}
        >
            {t('saveToAccount')}
        </button>
    );
}
