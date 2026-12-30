import { useTranslations } from 'next-intl';

import { HeartIcon } from '@/components/site/socialFeed/FeedIcons';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { cn } from '@/lib/utils';

const CARD =
    'absolute flex -translate-1/2 items-center rounded-[3.7cqw] bg-[linear-gradient(120deg,#f1efed,#fffdfb_30%)] shadow-[5cqw_6cqw_7cqw_-1cqw_rgba(40,50,60,.3)]';
const LINE = 'block rounded-full bg-[#d3cfcb]';

// A guest's comment, its words as two grey lines.
export function HeroComment() {
    const t = useTranslations('SiteSocialFeed.hero');

    return (
        <div className={cn(CARD, 'top-[40.1%] left-[43.4%] h-[15.6cqw] w-[83cqw] -rotate-13 pr-[3.6cqw] pl-[2.2cqw]')}>
            <FeedImage alt={t('commentAlt')} className="size-[12cqw] rounded-full object-cover" name="face-nefeli" sizes="28px" />
            <span className="ml-[3.4cqw] flex-1 space-y-[1.6cqw]">
                <span className={cn(LINE, 'h-[2.9cqw] w-[51cqw]')} />
                <span className={cn(LINE, 'h-[2.4cqw] w-[31cqw]')} />
            </span>
            <HeartIcon className="size-[6.2cqw]" stroke="#8d8782" strokeWidth="1.5" />
        </div>
    );
}

// A reaction, and two of the guests who left one.
export function HeroLikes() {
    const t = useTranslations('SiteSocialFeed.hero.likesAlts');
    const face = 'size-[11.3cqw] rounded-full border-[.5cqw] border-white object-cover shadow-[0_.4cqw_1cqw_rgba(40,50,60,.35)]';

    return (
        <div className={cn(CARD, 'top-[36.1%] left-[42.6%] h-[16.8cqw] w-[79.8cqw] rotate-[10.5deg] pr-[3.8cqw] pl-[3.4cqw]')}>
            <svg aria-hidden="true" className="size-[12cqw]" viewBox="0 0 24 24">
                <defs>
                    <linearGradient id="feed-hero-heart" x1="0" x2="1" y1="0" y2="1">
                        <stop offset="0" stopColor="#ee6f6c" />
                        <stop offset="1" stopColor="#fbb04c" />
                    </linearGradient>
                </defs>
                <path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z" fill="url(#feed-hero-heart)" />
            </svg>
            <span className="ml-[2.2cqw] flex-1 space-y-[1.6cqw]">
                <span className={cn(LINE, 'h-[3cqw] w-[35.4cqw]')} />
                <span className={cn(LINE, 'h-[2.1cqw] w-[25.6cqw]')} />
            </span>
            <FeedImage alt={t('eleni')} className={cn(face, 'z-1')} name="face-eleni" sizes="28px" />
            <FeedImage alt={t('giorgos')} className={cn(face, '-ml-[2.6cqw]')} name="face-giorgos" sizes="28px" />
        </div>
    );
}
