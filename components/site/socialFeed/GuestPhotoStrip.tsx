import { useTranslations } from 'next-intl';

import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop, FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { SlidingStrip } from '@/components/site/socialFeed/SlidingStrip';
import type { FeedFaceName, FeedPictureName } from '@/lib/site/socialFeed/pictures';
import { cn } from '@/lib/utils';

type PhotoTexts = { alt: string; name: string; role: string; comment: string };

// The photo, who took it, and who comments.
const PHOTOS: [FeedPictureName, FeedFaceName, FeedFaceName][] = [
    ['dress-fitting', 'face-ioanna', 'face-anna'],
    ['night-out', 'face-maria-small', 'face-giorgos-small'],
    ['groom-friends', 'face-petros-small', 'face-ioanna-evening'],
    ['bride-earring', 'face-eleni-small', 'face-nikos'],
    ['church-guests', 'face-anna', 'face-katerina-small'],
    ['newlyweds-arrive', 'face-giorgos-small', 'face-sofia'],
    ['table-kiss', 'face-ioanna-evening', 'face-nefeli-small'],
    ['first-dance', 'face-nikos', 'face-orestis'],
    ['dance-floor', 'face-katerina-small', 'face-nefeli-paris'],
    ['party', 'face-sofia', 'face-ioanna'],
    ['morning-after', 'face-nefeli-small', 'face-maria-small'],
    ['paris-airport', 'face-orestis', 'face-petros-small'],
    ['paris', 'face-nefeli-paris', 'face-eleni-small'],
];
const REACTIONS = [
    ['emoji-love', 'emoji-heart', 'emoji-love', 'emoji-heart'],
    ['emoji-fire', 'emoji-glasses', 'emoji-love', 'emoji-fire'],
    ['emoji-glasses', 'emoji-fire', 'emoji-heart', 'emoji-glasses'],
    ['emoji-heart', 'emoji-love', 'emoji-glasses', 'emoji-love'],
    ['emoji-love', 'emoji-fire', 'emoji-heart', 'emoji-fire'],
] as const;
// Four reactions rise one after the other. `after` in seconds, `--w`: how far they sway, `--s`: their size.
const RISING = [
    { after: 0, className: '[--s:1.15] [--w:-4px]' },
    { after: 0.3, className: '[--s:.75] [--w:-26px]' },
    { after: 0.65, className: '[--s:.9] [--w:6px]' },
    { after: 1, className: '[--s:1.3] [--w:-16px]' },
];
// One photo after another gets its comment, all within one turn.
const REACTS_EVERY = 3.75;
const TURN = 9.75;

function GuestPhoto({ index, isLow, texts }: { index: number; isLow: boolean; texts: PhotoTexts }) {
    const [photo, author, commenter] = PHOTOS[index];
    const delay = -((index * REACTS_EVERY) % TURN);

    return (
        <div className={cn('flex-none', isLow && 'translate-y-5 min-[901px]:translate-y-7.5')}>
            <FeedLoop play={['photoLift', delay]}>
                <figure className="relative h-68 w-56.5 overflow-hidden rounded-[26px] shadow-[0_22px_34px_-26px_rgba(100,50,30,.8)] min-[901px]:h-75 min-[901px]:w-62.5 min-[901px]:rounded-[30px]">
                    <FeedImage
                        alt={texts.alt}
                        className="block size-full max-w-full object-cover"
                        name={photo}
                        sizes="(min-width: 901px) 250px, 226px"
                    />
                    {/* Author */}
                    <figcaption className="absolute right-2.5 bottom-2.5 left-2.5 flex items-center gap-1.25 rounded-full bg-[rgba(255,255,255,.94)] py-1.25 pr-3 pl-1.25 text-[13.5px] leading-[1.2] whitespace-nowrap">
                        <FeedImage alt={texts.name} className="mr-1 block size-7.5 max-w-full rounded-full" name={author} sizes="30px" />
                        <b>{texts.name}</b> · {texts.role}
                    </figcaption>
                    {/* Comment and reactions */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                        <FeedLoop
                            as="span"
                            className="absolute top-3 left-3 flex max-w-[calc(100%_-_24px)] origin-[0_100%] items-center gap-1.75 rounded-[20px_20px_20px_5px] bg-white py-1.25 pr-3.5 pl-1.25 text-[15px] leading-[1.2] font-semibold whitespace-nowrap text-[#1d1d1f] shadow-[0_10px_20px_-10px_rgba(60,20,20,.6)]"
                            play={['photoComment', delay]}
                        >
                            <FeedImage
                                alt={texts.comment}
                                className="block size-7 max-w-full rounded-full object-cover"
                                name={commenter}
                                sizes="28px"
                            />
                            {texts.comment}
                        </FeedLoop>
                        {RISING.map(({ after, className }, reaction) => (
                            <FeedLoop
                                as="span"
                                className={cn('absolute right-6 bottom-14.5 size-8.5', className)}
                                key={after}
                                play={['photoReaction', delay + after]}
                            >
                                <FeedImage
                                    alt={texts.comment}
                                    className="block size-full max-w-full object-contain filter-[drop-shadow(0_2px_4px_rgba(90,0,30,.4))]"
                                    name={REACTIONS[index % REACTIONS.length][reaction]}
                                    sizes="34px"
                                />
                            </FeedLoop>
                        ))}
                    </div>
                </figure>
            </FeedLoop>
        </div>
    );
}

// The guests' photos, passing by. Without movement it scrolls sideways.
export function GuestPhotoStrip() {
    const t = useTranslations('SiteSocialFeed.qr.with');
    const texts = t.raw('photos') as PhotoTexts[];

    return (
        <FeedScene className="mx-0 mt-12 mb-0 overflow-hidden pt-5 motion-reduce:overflow-x-auto min-[901px]:mx-0 min-[901px]:mt-6 min-[901px]:mb-0">
            <SlidingStrip
                aria-label={t('stripLabel')}
                className="flex w-max rounded-[30px] outline-[#ee6a59] focus-visible:outline-3"
                role="region"
                seconds={78}
                tabIndex={0}
            >
                {/* Twice, so that it never ends */}
                {[0, 1].map((round) => (
                    <div
                        aria-hidden={round === 1 || undefined}
                        className="flex gap-3 pt-0 pr-3 pb-12.5 pl-0 min-[901px]:gap-4 min-[901px]:pt-0 min-[901px]:pr-4 min-[901px]:pb-16 min-[901px]:pl-0"
                        key={round}
                    >
                        {texts.map((photo, index) => (
                            <GuestPhoto index={index} isLow={(round * texts.length + index) % 2 === 1} key={photo.alt} texts={photo} />
                        ))}
                    </div>
                ))}
            </SlidingStrip>
        </FeedScene>
    );
}
