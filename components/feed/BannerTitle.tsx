'use client';

import { FeedCoverTitleText } from '@/components/feed/FeedCoverTitleText';
import { useFeedCoverLookContext } from '@/hooks/useFeedCoverLookContext';
import { titleFontSize } from '@/lib/feedCoverTitle';
import { cn } from '@/lib/utils';

// subdued: smaller and softer, under a lone graduate's name on a Graduation event's top (KAN-306).
type BannerTitleProps = { title: string; subdued?: boolean };

// The event's title under a cover illustration, in the page's ink; on a new event's invitation, as its theme writes it.
export function BannerTitle({ title, subdued = false }: BannerTitleProps) {
    const look = useFeedCoverLookContext();
    if (look && !subdued) {
        return (
            <h1 className="feed-cover-title px-5 pt-5 pb-8 leading-tight" style={{ ...look.title, fontSize: titleFontSize(title, look.titleSize) }}>
                <FeedCoverTitleText title={title} stacked />
            </h1>
        );
    }

    return (
        <h1
            className={cn(
                'on-page event-heading px-5 pt-3 text-center alegreya-light leading-tight text-balance text-event-title',
                subdued ? 'text-[1.75rem] opacity-80' : 'text-4xl',
            )}
        >
            <FeedCoverTitleText title={title} />
        </h1>
    );
}
