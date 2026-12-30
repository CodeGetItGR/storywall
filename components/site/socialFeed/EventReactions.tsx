import { useTranslations } from 'next-intl';

import { EventLoop } from '@/components/site/socialFeed/EventTurn';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import type { EventSample } from '@/lib/site/socialFeed/eventSamples';
import { cn } from '@/lib/utils';

const PLACES = [
    'gap-3 absolute left-0.75 top-62.5 w-16.5 min-[901px]:left-9.5 min-[901px]:top-59 min-[901px]:w-23 min-[901px]:max-[1081px]:left-1',
    'gap-3 absolute right-0.5 top-85 w-18.5 min-[901px]:right-4 min-[901px]:top-82.5 min-[901px]:w-26 min-[901px]:max-[1081px]:right-0',
    'gap-3 absolute left-0.75 top-110 w-14.5 min-[901px]:left-5 min-[901px]:top-108 min-[901px]:w-20 min-[901px]:max-[1081px]:-left-2',
];

// Three reactions that pop up beside the phone.
export function EventReactions({ event }: { event: EventSample }) {
    const picture = useTranslations('SiteSocialFeed.pictures');

    return event.around.map((name, index) => (
        <EventLoop className={cn('pointer-events-none', PLACES[index])} key={PLACES[index]} picked="PICKED_REACTION" play={['eventReaction', index]}>
            <FeedImage alt={picture(name)} className="block h-auto w-full" name={name} sizes="104px" />
        </EventLoop>
    ));
}
