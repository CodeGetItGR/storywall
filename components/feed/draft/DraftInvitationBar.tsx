'use client';

import { ArrowLeft, Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Ref } from 'react';
import { createPortal } from 'react-dom';

import { BAR_ROUND, BAR_WRAPPER } from '@/components/feed/phase/barStyles';
import { AppLink } from '@/components/ui/AppLink';
import type { ElementSpan } from '@/hooks/useElementSpan';
import { useIsHydrated } from '@/hooks/useIsHydrated';
import { usePublishedHeight } from '@/hooks/usePublishedHeight';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

type DraftInvitationBarProps = {
    eventId: string;
    // The feed column the bar is centred on; null draws it across the screen.
    span: ElementSpan | null;
    // null: the viewer can't edit.
    onEdit: (() => void) | null;
    // Takes the focus back when editing ends.
    editRef?: Ref<HTMLButtonElement>;
};

// The bar over an invitation that isn't paid for yet: nobody else sees it, Edit, and the way to the payment on manage. In
// the feed bar's place, which has nothing to offer here. Portaled to body as FeedEditBar, which replaces it while editing.
export function DraftInvitationBar({ eventId, span, onEdit, editRef }: DraftInvitationBarProps) {
    const t = useTranslations('ManagePage.draft');
    const tFeed = useTranslations('FeedPage');
    const tEditor = useTranslations('FeedEditor');
    const hydrated = useIsHydrated();
    // The floating "report a problem" button and the page's end stay clear of the bar.
    const heightRef = usePublishedHeight('--draft-pay-bar-h');
    if (!hydrated) return null;

    return createPortal(
        <div
            ref={heightRef}
            data-draft-pay-bar=""
            style={span ? { left: span.left, width: span.width } : undefined}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center"
        >
            <div className={cn('w-full max-w-xl', BAR_WRAPPER)}>
                <section
                    aria-label={t('title')}
                    className="pointer-events-auto flex flex-wrap items-center gap-x-1 gap-y-2 rounded-3xl bg-white/95 p-2 font-sans shadow-[0_6px_24px_rgba(0,0,0,0.16)] backdrop-blur-sm sm:flex-nowrap sm:rounded-full"
                >
                    {/* Back: a computer has the menu on the left */}
                    <AppLink
                        href={routes.home}
                        aria-label={t('backToEvents')}
                        title={t('backToEvents')}
                        className={cn(BAR_ROUND, 'text-ink md:hidden')}
                    >
                        <ArrowLeft className="size-5" aria-hidden="true" />
                    </AppLink>

                    {/* Status */}
                    <div className="min-w-0 flex-1 px-1 md:pl-4">
                        <p className="text-sm font-bold text-ink">{t('title')}</p>
                        <p className="text-xs text-ink-muted">{tFeed('draftOnlyYou')}</p>
                    </div>

                    {/* Edit */}
                    {onEdit && (
                        <button
                            ref={editRef}
                            type="button"
                            onClick={onEdit}
                            aria-label={tEditor('edit')}
                            title={tEditor('edit')}
                            className={cn(BAR_ROUND, 'text-ink')}
                        >
                            <Pencil className="size-5" aria-hidden="true" />
                        </button>
                    )}

                    {/* Pay */}
                    <AppLink
                        href={routes.events.manage(eventId)}
                        className="inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-full bg-ink px-5 text-center text-sm font-semibold text-white focus-ring transition-opacity hover:opacity-90 sm:w-auto"
                    >
                        {t('payAndPublish')}
                    </AppLink>
                </section>
            </div>
        </div>,
        document.body,
    );
}
