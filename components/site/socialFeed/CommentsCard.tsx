import { useTranslations } from 'next-intl';

import { FeedCard } from '@/components/site/socialFeed/FeedCard';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { RolePill } from '@/components/site/socialFeed/RolePill';
import { cn } from '@/lib/utils';

type CommentTexts = { name: string; role: string; text: string };

// Who writes, and when in the turn the comment arrives (percent).
const COMMENTS = [
    { face: 'face-katerina-garden', start: 1 },
    { face: 'face-dimitris', start: 10 },
    { face: 'face-nefeli', start: 20 },
] as const;

// Two comments, and the bride's reply after her typing dots.
export function CommentsCard() {
    const t = useTranslations('SiteSocialFeed.feed.comments');
    const texts = t.raw('items') as CommentTexts[];

    return (
        <FeedCard
            className="bg-[linear-gradient(150deg,#e4dbff,#eef4ff)]"
            icon="comments"
            phoneRate={1.4}
            pictureClassName="flex-col items-stretch gap-3"
            rate={1.2}
            text={t('text')}
            title={t('title')}
        >
            {COMMENTS.map(({ face, start }, index) => {
                const { name, role, text } = texts[index];
                const isReply = index === COMMENTS.length - 1;
                const words = (
                    <>
                        <p className={cn('mb-0.75 text-[14px] leading-[1.4]', isReply && 'text-[16px] min-[901px]:text-[17px]')}>
                            <b>{name}</b>
                            <RolePill>{role}</RolePill>
                        </p>
                        <p className="text-[16px] leading-[1.4] min-[901px]:text-[17px]">{text}</p>
                    </>
                );
                return (
                    <FeedLoop
                        className={cn('flex max-w-full items-end gap-3 min-[901px]:max-w-[94%]', isReply && 'flex-row-reverse self-end')}
                        key={face}
                        play={['commentIn', start]}
                    >
                        <FeedImage
                            alt={name}
                            className="block size-11 max-w-full flex-none rounded-full border-2 border-white object-cover"
                            name={face}
                            sizes="44px"
                        />
                        <div
                            className={cn(
                                'relative rounded-[22px_22px_22px_6px] bg-white px-4.5 pt-3.25 pb-3.5 shadow-[0_14px_28px_-16px_rgba(110,80,210,.45)]',
                                isReply && 'rounded-[22px_22px_6px_22px]',
                            )}
                        >
                            {isReply ? (
                                <>
                                    <FeedLoop
                                        aria-hidden="true"
                                        className="absolute inset-0 flex items-center justify-center gap-1.5"
                                        play="REPLY_DOTS"
                                    >
                                        {[0, 1, 2].map((dot) => (
                                            <FeedLoop as="span" className="size-2.25 rounded-full bg-[#a892ee]" key={dot} play={['replyDot', dot]} />
                                        ))}
                                    </FeedLoop>
                                    <FeedLoop play="REPLY_TEXT">{words}</FeedLoop>
                                </>
                            ) : (
                                words
                            )}
                        </div>
                    </FeedLoop>
                );
            })}
        </FeedCard>
    );
}
