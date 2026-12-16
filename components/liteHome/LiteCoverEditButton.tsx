'use client';

import { Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { AppLink } from '@/components/ui/AppLink';

// The host's pencil on a lite event's banner: opens Settings at the cover photo, drawn like the feed's round banner buttons.
export function LiteCoverEditButton({ href }: { href: string }) {
    const t = useTranslations('ManagePage.settings.coverPhoto');
    return (
        <AppLink
            href={href}
            aria-label={t('change')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-background/92 text-ink shadow-[0_8px_22px_rgba(36,31,26,0.18)] transition-transform hover:-translate-y-0.5"
        >
            <Pencil className="h-4 w-4" aria-hidden="true" />
        </AppLink>
    );
}
