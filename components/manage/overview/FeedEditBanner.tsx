'use client';

import { Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { FeedEditFeatureIcon } from '@/components/manage/overview/FeedEditFeatureIcon';
import { AppLink } from '@/components/ui/AppLink';
import { FEED_EDIT_FEATURES, type FeedEditBannerState } from '@/lib/feedEditBanner';

type FeedEditBannerProps = { state: Exclude<FeedEditBannerState, null>; href: string };

// The Overview's invitation to customize the feed: unlock Save my date, or start editing.
// What hosts can change, and the action. On desktop the action sits beside the title and the list runs across.
export function FeedEditBanner({ state, href }: FeedEditBannerProps) {
    const t = useTranslations('FeedEditor.banner');

    return (
        <section className="flex flex-col gap-4 rounded-2xl bg-surface-muted p-4 sm:p-5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            {/* Title */}
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink lg:col-start-1 lg:row-start-1">
                {state === 'locked' && <Lock data-banner-lock className="h-4 w-4 shrink-0" aria-hidden="true" />}
                {t('title')}
            </h2>

            {/* What hosts can change */}
            <ul className="flex flex-col gap-2 lg:col-span-2 lg:row-start-2 lg:grid lg:grid-cols-5 lg:gap-3">
                {FEED_EDIT_FEATURES.map((feature) => (
                    <li key={feature} className="flex items-center gap-3 text-sm font-medium text-ink lg:flex-col lg:gap-2 lg:text-center">
                        <FeedEditFeatureIcon feature={feature} />
                        <span className="min-w-0">{t(`features.${feature}`)}</span>
                    </li>
                ))}
            </ul>

            {/* Action */}
            <AppLink
                href={href}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full px-5 py-2 text-center text-sm leading-tight font-semibold text-balance text-white transition-opacity bg-gradient-brand hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:w-auto sm:self-start lg:col-start-2 lg:row-start-1 lg:self-center"
            >
                {state === 'locked' ? t('unlock') : t('startEditing')}
            </AppLink>
        </section>
    );
}
