import type { ReactNode } from 'react';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { FeedTile, type FeedTileIcon } from '@/components/site/socialFeed/FeedTile';
import { cn } from '@/lib/utils';

type FeedCardProps = {
    children: ReactNode;
    // Its colours.
    className: string;
    icon: FeedTileIcon;
    phoneRate: number;
    pictureClassName?: string;
    rate: number;
    text: string;
    title: string;
};

// One thing guests do in the feed: its name, a sentence, and an example that moves.
export function FeedCard({ children, className, icon, phoneRate, pictureClassName, rate, text, title }: FeedCardProps) {
    return (
        <article>
            <FeedScene
                className={cn(
                    'group/tile flex h-full flex-col overflow-hidden rounded-[30px] px-4.5 pt-7 pb-6.5 min-[901px]:rounded-[36px] min-[901px]:px-9 min-[901px]:pt-9 min-[901px]:pb-8.5',
                    className,
                )}
                phoneRate={phoneRate}
                rate={rate}
            >
                {/* Name and sentence */}
                <div className="px-1 py-0 min-[901px]:p-0">
                    <h3
                        className={cn(
                            SITE_SERIF,
                            'flex items-center gap-3.5 text-[36px] leading-[1.05] font-normal tracking-[-.01em] min-[901px]:gap-4 min-[901px]:text-[42px]',
                        )}
                    >
                        <FeedTile className="min-[901px]:size-16 min-[901px]:rounded-[21px]" icon={icon} />
                        {title}
                    </h3>
                    <p className="mx-0 mt-2.5 mb-0 max-w-100 text-[17px] leading-[1.45] text-pretty text-[#3b3b3b] min-[901px]:text-[18px]">{text}</p>
                </div>
                {/* Example */}
                <div className={cn('mt-5.5 flex flex-1 items-center justify-center min-[901px]:mt-7', pictureClassName)}>{children}</div>
            </FeedScene>
        </article>
    );
}
