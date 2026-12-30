import { useTranslations } from 'next-intl';

import { FeedCard } from '@/components/site/socialFeed/FeedCard';
import { CommentIcon, HeartIcon } from '@/components/site/socialFeed/FeedIcons';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { RolePill } from '@/components/site/socialFeed/RolePill';

// A guest's post: the photo gets a heart, and the count goes from 64 to 65.
export function PostsCard() {
    const t = useTranslations('SiteSocialFeed.feed.posts');
    const picture = useTranslations('SiteSocialFeed.pictures');

    return (
        <FeedCard
            className="bg-[linear-gradient(150deg,#d3eeea,#ecf8e4)]"
            icon="posts"
            phoneRate={1.3}
            rate={1.1}
            text={t('text')}
            title={t('title')}
        >
            <div className="w-full max-w-100 rounded-[24px] bg-white p-4 shadow-[0_18px_36px_-26px_rgba(120,60,40,.55)]">
                {/* Author */}
                <div className="flex items-center gap-2.5">
                    <FeedImage
                        alt={t('author')}
                        className="block size-10 max-w-full flex-none rounded-full object-cover"
                        name="face-maria"
                        sizes="40px"
                    />
                    <div>
                        <b className="text-[15px] leading-[1.2] font-bold">{t('author')}</b>
                        <RolePill>{t('role')}</RolePill>
                        <small className="block text-[12.5px] leading-[1.3] text-[#777]">{t('ago')}</small>
                    </div>
                </div>
                <p className="mx-0 mt-2.5 mb-0 text-[15px] leading-[1.4]">{t('message')}</p>
                {/* Photo */}
                <div className="relative mt-3 overflow-hidden rounded-[20px]">
                    <FeedLoop play="POST_ZOOM">
                        <FeedImage
                            alt={t('photoAlt')}
                            className="block h-auto w-full max-w-full rounded-[20px] object-cover"
                            name="first-dance-wide"
                            sizes="(min-width: 901px) 368px, 90vw"
                        />
                    </FeedLoop>
                    <div className="absolute inset-0 grid place-items-center">
                        <FeedLoop play="POST_HEART">
                            <HeartIcon className="size-24 drop-shadow-[0_8px_18px_rgba(80,20,30,.45)]" fill="#fff" />
                        </FeedLoop>
                    </div>
                </div>
                {/* Reactions and comments */}
                <div className="mt-3 flex items-center gap-3.5 text-[13.5px] leading-none font-semibold text-[#6b625c]">
                    <span className="relative">
                        <HeartIcon className="size-5" stroke="#7d746e" strokeWidth="1.7" />
                        <FeedLoop as="span" className="absolute inset-0" play="LIKE_ICON">
                            <HeartIcon className="size-5" fill="#f0506e" stroke="#f0506e" strokeWidth="1.7" />
                        </FeedLoop>
                    </span>
                    <span className="flex items-center gap-1.25">
                        <CommentIcon className="size-5" stroke="#7d746e" strokeWidth="1.7" />3
                    </span>
                    <span className="ml-auto flex items-center gap-1.25 text-[#141414]">
                        <FeedImage alt={picture('love')} className="-mr-0.75 block size-5.5 max-w-full" name="emoji-love" sizes="22px" />
                        <FeedImage alt={picture('fire')} className="-mr-0.75 block size-5.5 max-w-full" name="emoji-fire" sizes="22px" />
                        <span className="ml-0.75 block h-[1.3em] overflow-hidden leading-[1.3em] not-italic">
                            <FeedLoop as="span" className="block" play="LIKE_COUNT">
                                <span className="block">64</span>
                                <span aria-hidden="true" className="block">
                                    65
                                </span>
                            </FeedLoop>
                        </span>
                    </span>
                </div>
            </div>
        </FeedCard>
    );
}
