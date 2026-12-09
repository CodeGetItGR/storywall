import { FeedCoverTitleText } from '@/components/feed/FeedCoverTitleText';
import { cn } from '@/lib/utils';

// clearPill: the Invitation | Social Feed pill sits half over the cover's bottom edge, so the title leaves it room.
// subdued: smaller and softer, under a lone graduate's name on a Graduation event's top (KAN-306).
type BannerTitleProps = { title: string; clearPill: boolean; subdued?: boolean };

// The event's title under a cover illustration, in the page's ink.
export function BannerTitle({ title, clearPill, subdued = false }: BannerTitleProps) {
    return (
        <h1
            className={cn(
                'on-page event-heading px-5 pt-3 text-center alegreya-light leading-tight text-balance text-event-title',
                subdued ? 'text-[1.75rem] opacity-80' : 'text-4xl',
                clearPill && 'pb-9',
            )}
        >
            <FeedCoverTitleText title={title} />
        </h1>
    );
}
