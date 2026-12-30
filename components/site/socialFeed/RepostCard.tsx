import { useTranslations } from 'next-intl';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { FeedTile } from '@/components/site/socialFeed/FeedTile';
import { RepostFeed } from '@/components/site/socialFeed/RepostFeed';
import { RepostTargets } from '@/components/site/socialFeed/RepostTargets';
import { cn } from '@/lib/utils';

export type RepostTexts = { name: string; role: string; ago: string; text: string; alt: string };

const LINES = 'absolute inset-0 size-full overflow-visible opacity-75';
const LINE = { fill: 'none', stroke: '#f0a25a', strokeLinecap: 'round' } as const;

// Guests' own posts fly from the feed to Facebook, Instagram and TikTok.
export function RepostCard() {
    const t = useTranslations('SiteSocialFeed.feed.repost');
    const posts = t.raw('posts') as RepostTexts[];

    return (
        <div className="group/tile grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-9.5 rounded-[24px] px-3 pt-7.5 pb-8 shadow-none [background:radial-gradient(60%_75%_at_4%_0%,#ffe6e4_0%,rgba(255,230,228,0)_100%),radial-gradient(60%_80%_at_100%_100%,#e6e4ff_0%,rgba(230,228,255,0)_100%),radial-gradient(50%_70%_at_0%_100%,#e3f6f4_0%,rgba(227,246,244,0)_100%),#f8f4fb] min-[901px]:gap-x-5 min-[901px]:gap-y-11 min-[901px]:rounded-[26px] min-[901px]:px-[max(36px,calc(50%_-_440px))] min-[901px]:pt-10.5 min-[901px]:pb-11.5">
            {/* Name and sentence */}
            <FeedTile icon="repost" />
            <div>
                <h3 className={cn(SITE_SERIF, 'text-[26px] leading-[1.2] font-normal min-[901px]:text-[32px]')}>{t('title')}</h3>
                <p className="mx-0 mt-2.5 mb-0 text-[16px] leading-[1.4] text-balance text-[#4a4a4a] min-[901px]:mx-0 min-[901px]:mt-2 min-[901px]:mb-0 min-[901px]:text-[17px]">
                    {t('text')}
                </p>
            </div>
            {/* The feed and the three networks */}
            <FeedScene
                className="@container relative col-span-full aspect-[100/187] w-full max-w-115 justify-self-center [--h:1.12] [--u:2.3cqw] [--up:0cqw] [--z:1.6] min-[901px]:aspect-[100/50] min-[901px]:max-w-none min-[901px]:[--u:1cqw] min-[901px]:[--up:-14cqw] min-[901px]:[--z:1.3]"
                phoneRate={1.4}
                rate={1.2}
            >
                {/* From the feed to each network: across on a computer, down on a phone */}
                <svg
                    aria-hidden="true"
                    className={cn(LINES, 'hidden min-[901px]:block')}
                    strokeDasharray="1.1 1.3"
                    strokeWidth=".35"
                    viewBox="0 0 100 50"
                    {...LINE}
                >
                    <path d="M33.5 20Q43 2 52.5 14.5M33.5 17Q50 -6 72 8.5M33.5 14Q60 -14 91.5 14.5" />
                </svg>
                <svg
                    aria-hidden="true"
                    className={cn(LINES, 'min-[901px]:hidden')}
                    strokeDasharray="1.9 2.2"
                    strokeWidth=".6"
                    viewBox="0 0 100 187"
                    {...LINE}
                >
                    <path d="M39 112.5Q16 114 15.5 138M50 112.5V126M61 112.5Q84 114 84.5 138" />
                </svg>
                <RepostFeed posts={posts} />
                <RepostTargets posts={posts} />
            </FeedScene>
        </div>
    );
}
