import { useTranslations } from 'next-intl';

import { CommentIcon, HeartIcon } from '@/components/site/socialFeed/FeedIcons';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { RolePill } from '@/components/site/socialFeed/RolePill';
import type { EventSample } from '@/lib/site/socialFeed/eventSamples';

// The first post of a sample event, with two comments.
export function EventPost({ event }: { event: EventSample }) {
    const t = useTranslations(`SiteSocialFeed.events.items.${event.key}.feed`);
    const picture = useTranslations('SiteSocialFeed.pictures');
    const comments = t.raw('comments') as { name: string; text: string }[];

    return (
        <>
            {/* Author */}
            <div className="flex items-center gap-2.25 px-2.25 py-0">
                <FeedImage
                    alt={t('author')}
                    className="block size-8.5 max-w-full flex-none rounded-full object-cover"
                    name={event.author}
                    sizes="34px"
                />
                <div>
                    <b className="text-[13.5px] leading-[1.2] font-bold">{t('author')}</b>
                    <RolePill className="px-1.75 text-[10.5px]">{t('role')}</RolePill>
                    <small className="block text-[11.5px] leading-[1.3] text-[#777]">{t('ago')}</small>
                </div>
            </div>
            <p className="mx-2.5 mt-2.25 mb-2.5 text-[13px] leading-[1.3] whitespace-nowrap">{t('message')}</p>
            {/* Photo */}
            <FeedImage alt={t('photoAlt')} className="block h-55.5 w-full max-w-full object-cover" name={event.photo} sizes="300px" />
            {/* Reactions and comments */}
            <div className="flex items-center gap-3.5 px-3.25 py-2.5 text-[13.5px] leading-none font-semibold text-[#6b625c]">
                <HeartIcon className="size-5" stroke="#7d746e" strokeWidth="1.7" />
                <span className="flex items-center gap-1.25">
                    <CommentIcon className="size-5" stroke="#7d746e" strokeWidth="1.7" />
                    {comments.length}
                </span>
                <span className="ml-auto flex items-center gap-1.25 text-[#141414]">
                    {event.reactions.map((name) => (
                        <FeedImage
                            alt={picture(name)}
                            className="-mr-0.75 block size-5.5 max-w-full"
                            key={name}
                            name={`emoji-${name}`}
                            sizes="22px"
                        />
                    ))}
                    <span className="ml-0.75">{event.likes}</span>
                </span>
            </div>
            <div className="bg-[#f6f5f4] px-3 pt-2.75 pb-15">
                {comments.map(({ name, text }, index) => (
                    <div className="mb-2.25 flex items-center gap-2" key={name}>
                        <FeedImage
                            alt={name}
                            className="block size-6.75 max-w-full rounded-full object-cover"
                            name={event.commenters[index]}
                            sizes="27px"
                        />
                        <p className="text-[12.5px] leading-[1.3]">
                            <b className="block">{name}</b>
                            {text}
                        </p>
                    </div>
                ))}
            </div>
        </>
    );
}
