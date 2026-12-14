'use client';

import { Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';

// A quiet link at the end of the page that opens "Write to us".
export function BusinessContactSection({ onOpenAction }: { onOpenAction: () => void }) {
    const t = useTranslations('BusinessPage.contact');

    return (
        <div id="business-contact" className="border-t border-border pt-2">
            <button
                type="button"
                onClick={onOpenAction}
                className="flex min-h-11 items-center gap-2 rounded-full text-sm font-semibold text-ink-muted focus-ring hover:text-ink"
            >
                <Mail className="size-4" aria-hidden="true" />
                {t('title')}
            </button>
        </div>
    );
}
