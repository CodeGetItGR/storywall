import { useTranslations } from 'next-intl';

import { PostSkeleton } from '@/components/feed/PostSkeleton';
import { StorySkeleton } from '@/components/feed/StorySkeleton';
import { HideComposerFab } from '@/components/layout/mobile-tab-bar/HideComposerFab';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// Whether the page will have the header. Unknown: its room is kept with nothing in it, so it never flashes.
type FeedPageSkeletonProps = { header?: 'shown' | 'hidden' | 'unknown' };

export function FeedPageSkeleton({ header = 'unknown' }: FeedPageSkeletonProps) {
    const t = useTranslations('FeedPage');

    return (
        <div className="mx-auto flex w-full flex-col lg:max-w-[42rem]" role="status" aria-label={t('loading')}>
            {/* Keeps the compose button away until the feed is ready */}
            <HideComposerFab />
            {/* Header */}
            {header !== 'hidden' && (
                <div className="sticky top-0 z-20 flex w-full items-center justify-between gap-4 bg-event/90 px-4 py-5 backdrop-blur-sm">
                    <Skeleton className={cn('h-8 w-[8.5rem] rounded-full sm:h-12 sm:w-44', header === 'unknown' && 'invisible')} />
                    <Skeleton className={cn('h-8 w-24 rounded-full', header === 'unknown' && 'invisible')} />
                </div>
            )}

            {/* Cover */}
            <section className={cn('px-3', header === 'hidden' && 'mt-3')}>
                <Skeleton className="aspect-[3/2] w-full rounded-lg" />
            </section>

            {/* Countdown and quick actions: the Invitation has none */}
            {header !== 'hidden' && (
                <section className="mt-1 flex h-15 items-center justify-between px-4">
                    <Skeleton className="h-9 w-32 rounded-lg" />
                    <div className="flex gap-1.5">
                        {Array.from({ length: 3 }).map((_, index) => (
                            <Skeleton key={index} className="size-10 rounded-[0.75rem]" />
                        ))}
                    </div>
                </section>
            )}

            <section className="mt-3 border-b border-border bg-event/90 px-4 py-4 backdrop-blur-sm">
                <div className="flex items-start gap-4 overflow-hidden">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <StorySkeleton key={index} />
                    ))}
                </div>
            </section>

            {/* Date and place */}
            <section className="mt-1 flex items-center justify-between px-4">
                <Skeleton className="h-3 w-24 rounded-full" />
                <Skeleton className="h-3 w-36 rounded-full" />
            </section>

            <section className="mt-5">
                <div className="flex flex-col px-0 pb-24 md:pb-10">
                    <div className="relative isolate mx-4 rounded-[1.75rem] bg-background/50 p-[1px] shadow-[0_14px_32px_rgba(36,31,26,0.12)] after:pointer-events-none after:absolute after:inset-[-3px] after:-z-10 after:rounded-[inherit] after:bg-linear-to-r after:from-[#c777b1]/20 after:via-primary/18 after:to-accent-orange/20 after:blur-xl sm:mx-5">
                        <div className="rounded-[calc(1.75rem-1px)] bg-card/95 px-4 py-4 sm:px-5">
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-10 w-10 rounded-full" />
                                <Skeleton className="h-10 flex-1 rounded-full" />
                                <Skeleton className="h-11 w-11 rounded-full" />
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 flex flex-col lg:px-2">
                        <PostSkeleton withMedia />
                        <PostSkeleton />
                    </div>
                </div>
            </section>
        </div>
    );
}
