'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { AppLink } from '@/components/ui/AppLink';
import { routes } from '@/lib/routes';

type Props = { eventId: string; onDismiss: () => void };

// One line on the feed when the wizard's theme couldn't be applied (KAN-345), with a way to the Theme page.
export function PendingThemeNotice({ eventId, onDismiss }: Props) {
    const t = useTranslations('FeedPage');
    return (
        <div role="status" className="mx-4 mt-3 flex items-center gap-1 rounded-2xl bg-surface-muted pl-4 text-sm text-ink">
            {/* Message */}
            <p className="min-w-0 flex-1 py-3">{t('themeNotApplied.text')}</p>
            {/* Actions */}
            <AppLink
                href={routes.events.manage(eventId, { tab: 'theme' })}
                onClick={onDismiss}
                className="focus-ring flex min-h-10 shrink-0 items-center rounded-full px-2 font-semibold underline-offset-2 hover:underline"
            >
                {t('themeNotApplied.pick')}
            </AppLink>
            <button
                type="button"
                aria-label={t('close')}
                onClick={onDismiss}
                className="focus-ring flex size-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink"
            >
                <X className="size-4" aria-hidden />
            </button>
        </div>
    );
}
