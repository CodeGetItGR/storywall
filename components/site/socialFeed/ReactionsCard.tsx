import { useTranslations } from 'next-intl';

import { FeedCard } from '@/components/site/socialFeed/FeedCard';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import { cn } from '@/lib/utils';

// What floats around the photo. `delay`: how far into its float it begins, in seconds.
const FLOATING = [
    { name: 'heart', delay: 0, className: '-top-8.5 w-31.5 -left-5 absolute min-[901px]:w-37 min-[901px]:-left-6.5' },
    { name: 'love', delay: -2, className: '-top-11 w-37.5 -right-19 absolute min-[901px]:w-45 min-[901px]:-right-22.5' },
    { name: 'fire', delay: -3.5, className: 'w-30 -left-4 -bottom-18 absolute min-[901px]:w-35 min-[901px]:-left-5 min-[901px]:-bottom-21' },
    { name: 'glasses', delay: -5, className: '-bottom-15 w-31 -right-12.5 absolute min-[901px]:w-35.5 min-[901px]:-right-13.5' },
] as const;
const COUNTED = ['love', 'heart', 'fire'] as const;

// A photo with reactions floating around it.
export function ReactionsCard() {
    const t = useTranslations('SiteSocialFeed.feed.reactions');
    const picture = useTranslations('SiteSocialFeed.pictures');

    return (
        <FeedCard
            className="bg-[linear-gradient(150deg,#ffe6b5,#fff5dd)]"
            icon="reactions"
            phoneRate={1.2}
            rate={1.1}
            text={t('text')}
            title={t('title')}
        >
            <div className="relative mx-0 mt-6.5 mb-6 w-[calc(100%_-_28px)] max-w-97.5 min-[901px]:w-full">
                {/* Photo */}
                <FeedImage
                    alt={t('photoAlt')}
                    className="block aspect-[1.55] h-auto w-full max-w-full rounded-[24px] border-8 border-white object-cover shadow-[0_26px_40px_-26px_rgba(120,80,20,.7)]"
                    name="couple-beach"
                    sizes="(min-width: 901px) 390px, 90vw"
                />
                {/* Floating reactions */}
                {FLOATING.map(({ name, delay, className }) => (
                    <FeedLoop className={cn('pointer-events-none', className)} key={name} play={['float', 6.5, delay]}>
                        <FeedImage alt={picture(name)} className="h-auto w-full" name={name} sizes="180px" />
                    </FeedLoop>
                ))}
                {/* Count */}
                <span className="absolute -bottom-5 left-1/2 flex w-max -translate-x-1/2 items-center gap-0.75 rounded-full bg-white py-2.25 pr-4.5 pl-3.5 text-[18px] leading-none font-bold shadow-[0_12px_24px_-12px_rgba(120,80,20,.6)]">
                    {COUNTED.map((name) => (
                        <FeedImage alt={picture(name)} className="size-6.5 last-of-type:mr-1.25" key={name} name={`emoji-${name}`} sizes="26px" />
                    ))}
                    41
                </span>
            </div>
        </FeedCard>
    );
}
