import { useTranslations } from 'next-intl';

import { FeedCard } from '@/components/site/socialFeed/FeedCard';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop } from '@/components/site/socialFeed/FeedMotion';
import type { FeedFaceName, FeedPictureName } from '@/lib/site/socialFeed/pictures';
import { cn } from '@/lib/utils';

type StoryTexts = { name: string; caption: string; alts: string[] };
type Story = { delay: number; face: FeedFaceName; pictures: { name: FeedPictureName; className?: string }[] };

const STORIES: Story[] = [
    { delay: 0, face: 'face-maria', pictures: [{ name: 'night-out' }, { name: 'beers' }] },
    {
        delay: -1.2,
        face: 'face-danai',
        pictures: [
            { name: 'dress-fitting' },
            { name: 'bride-earring', className: 'object-[14%_50%]' },
            { name: 'morning-after', className: 'object-[34%_50%]' },
        ],
    },
    { delay: -2.4, face: 'face-eleni', pictures: [{ name: 'party' }, { name: 'dance-floor' }, { name: 'table-kiss' }] },
];

// Three guests' stories, each going through its own photos.
export function StoriesCard() {
    const t = useTranslations('SiteSocialFeed.feed.stories');
    const texts = t.raw('items') as StoryTexts[];

    return (
        <FeedCard
            className="bg-[linear-gradient(150deg,#fbdbe5,#fdece4)]"
            icon="stories"
            phoneRate={1.1}
            pictureClassName="items-end gap-3 min-[901px]:items-center min-[901px]:gap-4"
            rate={1}
            text={t('text')}
            title={t('title')}
        >
            {STORIES.map(({ delay, face, pictures }, story) => (
                <figure className={cn('flex-[1_1_0] text-center', story === 1 && 'grow-[1.17]')} key={face}>
                    {/* Story */}
                    <div className="relative aspect-[9/18] overflow-hidden rounded-[22px] shadow-[0_0_0_3px_#fff,0_0_0_6px_#f27f7a,0_24px_36px_-20px_rgba(120,40,60,.6)] before:absolute before:inset-x-0 before:top-0 before:bottom-[60%] before:z-1 before:bg-[linear-gradient(rgba(0,0,0,.5),transparent)] before:content-['']">
                        {pictures.map(({ name, className }, index) => (
                            <FeedLoop className="absolute inset-0" key={name} play={['storyPicture', index, pictures.length, delay]}>
                                <FeedImage
                                    alt={texts[story].alts[index]}
                                    className={cn('size-full object-cover', className)}
                                    name={name}
                                    sizes="(min-width: 901px) 160px, 34vw"
                                />
                            </FeedLoop>
                        ))}
                        {/* Progress and author */}
                        <span className="absolute top-2.5 right-2.5 left-2.5 z-2 flex gap-1">
                            {pictures.map(({ name }, index) => (
                                <span className="h-0.75 flex-1 overflow-hidden rounded-[3px] bg-white/45" key={name}>
                                    <FeedLoop
                                        as="span"
                                        className="block size-full origin-left bg-white"
                                        play={['storyBar', index, pictures.length, delay]}
                                    />
                                </span>
                            ))}
                        </span>
                        <span className="absolute top-5 left-2 z-2 flex items-center gap-1.25 text-[12px] leading-none font-bold text-white min-[901px]:left-2.5 min-[901px]:gap-1.5 min-[901px]:text-[13px]">
                            <FeedImage
                                alt={texts[story].name}
                                className="block size-5.5 max-w-full rounded-full border-2 border-white object-cover min-[901px]:size-6.5"
                                name={face}
                                sizes="26px"
                            />
                            {texts[story].name}
                        </span>
                    </div>
                    <figcaption className="mt-3.5 text-[13.5px] leading-[1.2] font-semibold min-[901px]:mt-4 min-[901px]:text-[15px]">
                        {texts[story].caption}
                    </figcaption>
                </figure>
            ))}
        </FeedCard>
    );
}
