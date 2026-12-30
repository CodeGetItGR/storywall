import { useTranslations } from 'next-intl';

import { Logo } from '@/components/common/Logo';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { ACTION_DRAWINGS, LineDrawing } from '@/components/site/socialFeed/eventDrawings';
import { EventPost } from '@/components/site/socialFeed/EventPost';
import { EventStories } from '@/components/site/socialFeed/EventStories';
import { EventLoop } from '@/components/site/socialFeed/EventTurn';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import type { EventSample } from '@/lib/site/socialFeed/eventSamples';
import { cn } from '@/lib/utils';

// The feed of a sample event, as its guests see it on their phone.
export function EventFeed({ event }: { event: EventSample }) {
    const t = useTranslations(`SiteSocialFeed.events.items.${event.key}.feed`);
    const common = useTranslations('SiteSocialFeed.events.feed');
    const units = common.raw('units') as string[];

    return (
        <>
            {/* Header: logo and countdown. It reaches up to the screen's edge, over the feed that scrolls behind it. */}
            <div className="relative z-2 -mt-3 flex h-14 justify-end gap-2.75 bg-white pt-4.25 pr-3.75 pb-0 pl-2.5">
                <Logo className="-mt-0.5 mr-auto gap-1.5" iconClassName="h-6 w-auto" wordmarkClassName="h-5 w-auto" />
                {event.countdown.map((value, index) => (
                    <span className={cn(SITE_SERIF, 'text-center text-[12px] leading-none font-normal text-[#6b625c]')} key={units[index]}>
                        <b className={cn(SITE_SERIF, 'block text-[15.5px] leading-[1.1] font-bold text-[#141414]')}>{value}</b>
                        {units[index]}
                    </span>
                ))}
            </div>
            <EventLoop className="[--fe:-318px]" picked="PICKED_SCROLL" play="FEED_SCROLL">
                {/* Cover */}
                <div className="relative mx-1.25 my-0 h-48.5 overflow-hidden rounded-[18px] after:absolute after:inset-x-0 after:top-[45%] after:bottom-0 after:bg-[linear-gradient(transparent,rgba(30,15,10,.72))] after:content-['']">
                    <FeedImage
                        alt={t('coverAlt')}
                        className={cn('block size-full max-w-full object-cover', event.cover.inPhone)}
                        name={event.cover.phoneName ?? event.cover.name}
                        sizes="300px"
                    />
                    <b className={cn(SITE_SERIF, 'absolute bottom-6.25 left-4 z-1 text-[21px] leading-[1.1] font-normal text-white')}>{t('name')}</b>
                    <div className="absolute top-2.5 right-2.5 bottom-6.25 z-1 flex flex-col gap-2.25">
                        {event.actions.map((action) => (
                            <span className="grid size-7.25 place-items-center rounded-full bg-white last:mt-auto" key={action}>
                                <LineDrawing className="size-4.5" stroke="#ee8a62" strokeWidth="1.5">
                                    {ACTION_DRAWINGS[action]}
                                </LineDrawing>
                            </span>
                        ))}
                    </div>
                </div>
                {/* Invitation or feed */}
                <div className="relative z-1 mx-auto -mt-3.5 mb-0 flex w-44.5 rounded-[20px] bg-white p-0.5 text-center text-[11.5px] leading-[22px] font-normal shadow-[0_5px_12px_-4px_rgba(80,40,30,.35)]">
                    <span className="flex-1">{common('invitation')}</span>
                    <span className="flex-1 rounded-[20px] bg-[linear-gradient(90deg,#c878b0,#fbab51)] text-white">{common('feed')}</span>
                </div>
                {/* Date and place */}
                <div
                    className={cn(
                        SITE_SERIF,
                        'flex justify-between pt-3.25 pr-3 pb-3 pl-2.75 text-[12px] leading-none font-normal whitespace-nowrap text-[#4d4742]',
                    )}
                >
                    <span className="flex items-center gap-1.25">
                        <LineDrawing className="size-3.5" stroke="#3a3532" strokeWidth="1.8">
                            {ACTION_DRAWINGS.calendar}
                        </LineDrawing>
                        {t('date')}
                    </span>
                    <span className="flex items-center gap-1.25">
                        <LineDrawing className="size-3.5" stroke="#3a3532" strokeWidth="1.8">
                            {ACTION_DRAWINGS.place}
                        </LineDrawing>
                        {t('place')}
                    </span>
                </div>
                <EventStories event={event} />
                <EventPost event={event} />
            </EventLoop>
        </>
    );
}
