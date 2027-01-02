import { useTranslations } from 'next-intl';

import { CommentIcon, HeartIcon } from '@/components/site/socialFeed/FeedIcons';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import type { RepostTexts } from '@/components/site/socialFeed/RepostCard';

const POSTS = [
    { face: 'face-anna', photo: 'church-guests', comments: 5, reactions: ['love', 'heart'], count: 48 },
    { face: 'face-petros-small', photo: 'groom-friends', comments: 8, reactions: ['fire', 'love'], count: 57 },
    { face: 'face-sofia', photo: 'party', comments: 11, reactions: ['fire', 'heart'], count: 72 },
] as const;

function RepostPost({ index, texts }: { index: number; texts: RepostTexts }) {
    const picture = useTranslations('SiteSocialFeed.pictures');
    const { face, photo, comments, reactions, count } = POSTS[index];

    return (
        <div className="mb-[3.22cqw] h-[83.95cqw] rounded-[5.52cqw] bg-white p-[3.45cqw] min-[901px]:mb-[1.4cqw] min-[901px]:h-[36.5cqw] min-[901px]:rounded-[2.4cqw] min-[901px]:p-[1.5cqw]">
            {/* Author */}
            <div className="mb-[1.84cqw] flex h-[12.42cqw] items-center gap-[2.3cqw] min-[901px]:mb-[.8cqw] min-[901px]:h-[5.4cqw] min-[901px]:gap-[1cqw]">
                <FeedImage
                    alt={texts.name}
                    className="block size-[11.04cqw] max-w-full rounded-full object-cover min-[901px]:size-[4.8cqw]"
                    name={face}
                    sizes="48px"
                />
                <div>
                    <b className="text-[5.06cqw] leading-[1.2] text-[#1d1d1f] min-[901px]:text-[2.2cqw]">{texts.name}</b>
                    <span className="ml-[1.61cqw] rounded-full bg-[#fbe9df] px-[2.07cqw] py-[.575cqw] text-[3.68cqw] font-semibold whitespace-nowrap text-[#8a5140] min-[901px]:ml-[.7cqw] min-[901px]:px-[.9cqw] min-[901px]:py-[.25cqw] min-[901px]:text-[1.6cqw]">
                        {texts.role}
                    </span>
                    <small className="block text-[3.91cqw] leading-[1.25] text-[#777] min-[901px]:text-[1.7cqw]">{texts.ago}</small>
                </div>
            </div>
            <p className="mx-0 mt-0 mb-[2.3cqw] h-[6.67cqw] text-[4.715cqw] leading-[6.67cqw] text-balance whitespace-nowrap text-[#1d1d1f] min-[901px]:mx-0 min-[901px]:mt-0 min-[901px]:mb-[1cqw] min-[901px]:h-[2.9cqw] min-[901px]:text-[2.05cqw] min-[901px]:leading-[2.9cqw]">
                {texts.text}
            </p>
            <FeedImage
                alt={texts.alt}
                className="block h-[43.7cqw] w-full max-w-full rounded-[3.91cqw] object-cover object-[50%_45%] min-[901px]:h-[19cqw] min-[901px]:rounded-[1.7cqw]"
                name={photo}
                sizes="(min-width: 901px) 240px, 60vw"
            />
            {/* Reactions and comments */}
            <div className="flex h-[10.12cqw] items-center gap-[2.3cqw] pt-[2.07cqw] text-[4.37cqw] text-[#555] min-[901px]:h-[4.4cqw] min-[901px]:gap-[1cqw] min-[901px]:pt-[.9cqw] min-[901px]:text-[1.9cqw]">
                <HeartIcon className="size-[5.75cqw] min-[901px]:size-[2.5cqw]" stroke="#777" strokeWidth="1.8" />
                <CommentIcon className="size-[5.75cqw] min-[901px]:size-[2.5cqw]" stroke="#777" strokeWidth="1.8" />
                <span className="ml-[-1.15cqw] min-[901px]:ml-[-.5cqw]">{comments}</span>
                <span className="ml-auto flex items-center gap-[.46cqw] font-bold text-[#1d1d1f] min-[901px]:gap-[.2cqw]">
                    {reactions.map((name) => (
                        <FeedImage
                            alt={picture(name)}
                            className="block size-[5.98cqw] max-w-full object-contain min-[901px]:size-[2.6cqw]"
                            key={name}
                            name={`emoji-${name}`}
                            sizes="26px"
                        />
                    ))}
                    {count}
                </span>
            </div>
        </div>
    );
}

// The feed, moving to the next post after each repost. The first one follows the last, so it never jumps.
export function RepostFeed({ posts }: { posts: RepostTexts[] }) {
    const t = useTranslations('SiteSocialFeed.events.feed');

    return (
        <div className="absolute top-0 left-[12.05cqw] h-[110.4cqw] w-[75.9cqw] rounded-[7.82cqw] bg-[#f6f2f8] p-[3.68cqw] shadow-[inset_0_0_0_1px_#fff,0_20px_40px_-18px_rgba(105,80,140,.55)] min-[901px]:top-[1cqw] min-[901px]:left-0 min-[901px]:h-[48cqw] min-[901px]:w-[33cqw] min-[901px]:rounded-[3.4cqw] min-[901px]:p-[1.6cqw]">
            <b className="block h-[10.58cqw] pl-[1.38cqw] text-[5.29cqw] leading-[8.28cqw] text-[#1d1d1f] min-[901px]:h-[4.6cqw] min-[901px]:pl-[.6cqw] min-[901px]:text-[2.3cqw] min-[901px]:leading-[3.6cqw]">
                {t('feed')}
            </b>
            <div className="h-[92cqw] overflow-hidden rounded-[5.52cqw] min-[901px]:h-[40cqw] min-[901px]:rounded-[2.4cqw]">
                <FeedLoop play="REPOST_SCROLL">
                    {posts.map((texts, index) => (
                        <RepostPost index={index} key={texts.name} texts={texts} />
                    ))}
                    <div aria-hidden="true">
                        <RepostPost index={0} texts={posts[0]} />
                    </div>
                </FeedLoop>
            </div>
        </div>
    );
}
