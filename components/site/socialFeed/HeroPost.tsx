import { useTranslations } from 'next-intl';

import { CommentIcon, HeartIcon } from '@/components/site/socialFeed/FeedIcons';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';

// The bride's post, its words as two grey lines.
export function HeroPost() {
    const t = useTranslations('SiteSocialFeed.hero');

    return (
        <div className="absolute top-[42.1%] left-[41.4%] h-[54.2cqw] w-[75.8cqw] -translate-1/2 -rotate-10 rounded-[3.4cqw] bg-[#fdfbf9] px-[1.8cqw] shadow-[4cqw_6cqw_7cqw_-1cqw_rgba(40,50,60,.3)]">
            {/* Author */}
            <div className="flex h-[12cqw] items-center gap-[2cqw] pl-[.9cqw]">
                <FeedImage alt={t('brideAlt')} className="size-[8.3cqw] rounded-full object-cover" name="face-bride" sizes="28px" />
                <span className="flex-1 space-y-[1.6cqw]">
                    <span className="block h-[1.8cqw] w-[26cqw] rounded-full bg-[#d3cfcb]" />
                    <span className="block h-[1.8cqw] w-[20cqw] rounded-full bg-[#d3cfcb]" />
                </span>
                <svg aria-hidden="true" className="mr-[1cqw] h-[.7cqw]" fill="#a29c97" viewBox="0 0 18 4">
                    <circle cx="2" cy="2" r="2" />
                    <circle cx="9" cy="2" r="2" />
                    <circle cx="16" cy="2" r="2" />
                </svg>
            </div>
            {/* Photo */}
            <FeedImage alt={t('danceAlt')} className="h-[34cqw] w-full rounded-[1.9cqw] object-cover" name="couple-laughing" sizes="190px" />
            {/* Reactions */}
            <div className="flex h-[8cqw] items-center gap-[1.7cqw] pl-[.4cqw]">
                <HeartIcon className="size-[5.2cqw]" fill="#ee5a4f" />
                <CommentIcon className="size-[4.7cqw]" stroke="#7d746e" strokeWidth="1.6" />
            </div>
        </div>
    );
}
