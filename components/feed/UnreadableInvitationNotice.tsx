'use client';

import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';

function refreshPage() {
    window.location.reload();
}

type Props = { onRefresh?: () => void; className?: string };

// For the host whose open page is too old to read their saved invitation: what it shows only stands in for it, so
// nothing can be edited until the page loads again.
export function UnreadableInvitationNotice({ onRefresh = refreshPage, className }: Props) {
    const t = useTranslations('FeedPage');
    return (
        <div role="status" className={cn('flex items-center gap-1 rounded-2xl bg-surface-muted pr-2 pl-4 text-sm text-ink', className)}>
            {/* Message */}
            <p className="min-w-0 flex-1 py-3">{t('unreadableInvitation.text')}</p>
            {/* Refresh */}
            <button
                type="button"
                onClick={onRefresh}
                className="flex min-h-10 shrink-0 items-center rounded-full px-2 font-semibold underline-offset-2 focus-ring hover:underline"
            >
                {t('unreadableInvitation.refresh')}
            </button>
        </div>
    );
}
