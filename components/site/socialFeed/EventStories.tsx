import { useTranslations } from 'next-intl';

import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import type { EventSample } from '@/lib/site/socialFeed/eventSamples';
import type { FeedFaceName } from '@/lib/site/socialFeed/pictures';
import { cn } from '@/lib/utils';

const RING = 'mb-1.5 block size-13 rounded-full bg-[linear-gradient(140deg,#f4657e,#fba24d)] p-0.5';

function Face({ alt, className, name }: { alt: string; className?: string; name: FeedFaceName }) {
    return (
        <span className={cn(RING, className)}>
            <FeedImage alt={alt} className="block size-full max-w-full rounded-full border-2 border-white object-cover" name={name} sizes="48px" />
        </span>
    );
}

// The row of stories: the visitor's own, the day's schedule, and the guests'.
export function EventStories({ event }: { event: EventSample }) {
    const t = useTranslations(`SiteSocialFeed.events.items.${event.key}.feed`);
    const common = useTranslations('SiteSocialFeed.events.feed');
    const guests = t.raw('stories') as string[];

    return (
        <div className="flex gap-2.25 pt-0 pr-0 pb-3 pl-2.25 text-center text-[10.5px] leading-none font-normal whitespace-nowrap text-[#6b625c]">
            <span className="relative w-13 flex-none">
                <Face alt={common('story')} className="bg-[#eadfd6] bg-none" name="face-eleni" />
                <span
                    aria-hidden="true"
                    className="absolute top-9 -right-0.5 size-4.25 rounded-full border-[1.5px] border-white bg-[linear-gradient(140deg,#f4657e,#fba24d)] text-[14px] leading-[14px] font-semibold text-white"
                >
                    +
                </span>
                {common('story')}
            </span>
            <span className="relative w-13 flex-none">
                <span className="mb-1.5 flex size-13 flex-col justify-center rounded-full border-2 border-transparent p-0.5 text-[14px] leading-[1.1] font-bold text-[#a4501d] not-italic [background:linear-gradient(#fdf1bd,#fdf1bd)_padding-box,linear-gradient(140deg,#f4657e,#fba24d)_border-box]">
                    <small className="text-[9px]">{t('month')}</small>
                    {event.day}
                </span>
                {common('schedule')}
            </span>
            {event.stories.map((name, index) => (
                <span className="relative w-13 flex-none" key={name}>
                    <Face alt={guests[index]} name={name} />
                    {guests[index]}
                </span>
            ))}
        </div>
    );
}
