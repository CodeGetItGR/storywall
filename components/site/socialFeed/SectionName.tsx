import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedTile, type FeedTileIcon } from '@/components/site/socialFeed/FeedTile';
import { cn } from '@/lib/utils';

type SectionNameProps = { children: string; icon: FeedTileIcon; iconClassName?: string };

// The product a section is about, above its heading.
export function SectionName({ children, icon, iconClassName }: SectionNameProps) {
    return (
        <span className="group/tile mb-5.5 inline-flex items-center gap-3.25 text-left tracking-normal normal-case min-[901px]:mb-6.5 min-[901px]:gap-4">
            <FeedTile className={cn('min-[901px]:size-16 min-[901px]:rounded-[21px]', iconClassName)} icon={icon} />
            <span className={cn(SITE_SERIF, 'text-[26px] leading-[1.15] text-[#1d1d1f] min-[901px]:text-[32px]')}>{children}</span>
        </span>
    );
}
