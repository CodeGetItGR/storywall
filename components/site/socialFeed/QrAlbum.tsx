import { useTranslations } from 'next-intl';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { FeedImage } from '@/components/site/socialFeed/FeedImage';
import { FeedLoop, FeedScene } from '@/components/site/socialFeed/FeedMotion';
import { FlowingLine } from '@/components/site/socialFeed/FlowingLine';
import { cn } from '@/lib/utils';

// `--x`, `--y`: from its place in the album back to the phone that took it.
const PHOTOS = [
    { name: 'church-guests', from: '[--x:45.24cqw] [--y:-100cqw] min-[901px]:[--x:-40.44cqw] min-[901px]:[--y:-4.1cqw]' },
    { name: 'night-out', from: '[--x:21.61cqw] [--y:-100cqw] min-[901px]:[--x:-50.21cqw] min-[901px]:[--y:-4.1cqw]' },
    { name: 'first-dance', from: '[--x:-2.01cqw] [--y:-100cqw] min-[901px]:[--x:-59.99cqw] min-[901px]:[--y:-4.1cqw]', isVideo: true },
    { name: 'groom-friends', from: '[--x:-25.64cqw] [--y:-100cqw] min-[901px]:[--x:-69.76cqw] min-[901px]:[--y:-4.1cqw]' },
    { name: 'bride-earring', from: '[--x:45.24cqw] [--y:-127.5cqw] min-[901px]:[--x:-40.44cqw] min-[901px]:[--y:-15.8cqw]' },
    { name: 'party', from: '[--x:21.61cqw] [--y:-127.5cqw] min-[901px]:[--x:-50.21cqw] min-[901px]:[--y:-15.8cqw]', isVideo: true },
    { name: 'newlyweds-arrive', from: '[--x:-2.01cqw] [--y:-127.5cqw] min-[901px]:[--x:-59.99cqw] min-[901px]:[--y:-15.8cqw]' },
    { name: 'paris', from: '[--x:-25.64cqw] [--y:-127.5cqw] min-[901px]:[--x:-69.76cqw] min-[901px]:[--y:-15.8cqw]' },
] as const;
const FIRST_COUNT = 240;

// Where each photo's words are among the guests' photos further down.
const TEXT_INDEX: Record<(typeof PHOTOS)[number]['name'], number> = {
    'night-out': 1,
    'groom-friends': 2,
    'bride-earring': 3,
    'church-guests': 4,
    'newlyweds-arrive': 5,
    'first-dance': 7,
    party: 9,
    paris: 12,
};

// A guest scans the QR on the table, and photos fly from the phone into the album.
export function QrAlbum() {
    const t = useTranslations('SiteSocialFeed.qr.with');
    const texts = t.raw('photos') as { alt: string }[];
    const last = FIRST_COUNT + PHOTOS.length;

    return (
        <FeedScene
            className="@container relative mx-5 mt-10 mb-0 aspect-[100/167] [--v:0cqw] min-[901px]:mx-11 min-[901px]:mt-9.5 min-[901px]:mb-0 min-[901px]:aspect-[100/32.3] min-[901px]:[--v:-5cqw]"
            phoneRate={1.6}
            rate={1.35}
            start={0.9}
        >
            {/* The guest's phone */}
            <div className="absolute top-0 left-0 w-[100cqw] min-[901px]:w-[40cqw]">
                <FeedImage
                    alt={t('scanAlt')}
                    className="block aspect-[1142/856] h-auto w-full max-w-full rounded-[26px] object-cover shadow-[0_26px_44px_-28px_rgba(120,60,40,.7)] min-[901px]:rounded-[30px]"
                    name="qr-table"
                    sizes="(min-width: 901px) 384px, 90vw"
                />
                <span
                    aria-hidden="true"
                    className="absolute top-[27.3%] left-[59.8%] aspect-[1/1.12] w-[16.5%] transform-[translate(-50%,-50%)_rotate(-7deg)] overflow-hidden rounded-[12%] shadow-[0_0_0_3px_#fff,0_0_0_9px_rgba(255,255,255,.35)]"
                >
                    <FeedLoop
                        as="span"
                        className="absolute top-0 right-0 left-0 h-[34%] border-b-3 border-[#ff5470] bg-[linear-gradient(180deg,rgba(255,96,120,0),rgba(255,96,120,.55))] motion-reduce:hidden"
                        play="QR_SCAN_LIGHT"
                    />
                </span>
                <span aria-hidden="true" className="absolute top-[27.3%] left-[59.8%] aspect-[1/1.12] w-[16.5%] -translate-1/2 -rotate-7">
                    <FeedLoop
                        as="span"
                        className="block size-full rounded-[12%] shadow-[0_0_0_4px_#3fce8a,0_0_0_12px_rgba(63,206,138,.32)]"
                        play="QR_SCAN_FRAME"
                    />
                </span>
            </div>
            {/* On their way */}
            <FlowingLine
                className="hidden min-[901px]:block"
                color="#ee8f66"
                d="M41 13.5Q50 12.5 57.3 5M41 15H57.3M41 16.5Q50 17.5 57.3 25"
                dash={0.75}
                gap={0.85}
                height={31}
                strokeWidth={0.22}
            />
            <FlowingLine
                className="min-[901px]:hidden"
                color="#ee8f66"
                d="M47 77Q45 86 22 91.5M50 77V91.5M53 77Q55 86 78 91.5"
                dash={1.9}
                gap={2.2}
                height={166}
                strokeWidth={0.6}
            />
            {/* The album */}
            <FeedLoop
                className="absolute top-[93cqw] left-0 z-1 w-[100cqw] rounded-[26px] bg-white p-[4cqw] shadow-[0_30px_50px_-30px_rgba(150,80,50,.6)] min-[901px]:top-0 min-[901px]:left-[58cqw] min-[901px]:w-[42cqw] min-[901px]:rounded-[30px] min-[901px]:p-[2cqw]"
                play="ALBUM_BUMP"
            >
                <div className="flex h-[11cqw] items-start justify-between leading-none min-[901px]:h-[5cqw]">
                    <b className={cn(SITE_SERIF, 'text-[6.2cqw] leading-[1.35] font-normal text-[#1d1d1f] min-[901px]:text-[2.5cqw]')}>
                        {t('album')}
                    </b>
                    <span className="grid rounded-full bg-[linear-gradient(90deg,#f0686f,#f9a14f)] px-[3.2cqw] py-[1.7cqw] text-[4.2cqw] font-bold text-white tabular-nums min-[901px]:px-[1.3cqw] min-[901px]:py-[.7cqw] min-[901px]:text-[1.65cqw]">
                        {Array.from({ length: PHOTOS.length + 1 }, (_, index) => (
                            <FeedLoop
                                aria-hidden={FIRST_COUNT + index !== last || undefined}
                                as="span"
                                className="col-start-1 row-start-1"
                                key={index}
                                play={['albumCount', index, PHOTOS.length]}
                            >
                                {FIRST_COUNT + index}
                            </FeedLoop>
                        ))}
                    </span>
                </div>
                <div className="grid grid-cols-4 gap-[2.5cqw] min-[901px]:gap-[1.1cqw]">
                    {PHOTOS.map(({ name, from, ...photo }, index) => (
                        <div
                            className="relative h-[25cqw] rounded-[3cqw] bg-[#fbf0ea] min-[901px]:h-[10.6cqw] min-[901px]:rounded-[1.3cqw]"
                            key={name}
                        >
                            <FeedLoop className={cn('relative size-full', from)} play={['albumPhoto', index]}>
                                <FeedImage
                                    alt={texts[TEXT_INDEX[name]].alt}
                                    className="block size-full max-w-full rounded-[3cqw] object-cover min-[901px]:rounded-[1.3cqw]"
                                    name={name}
                                    sizes="(min-width: 901px) 100px, 22vw"
                                />
                            </FeedLoop>
                            {'isVideo' in photo && (
                                <FeedLoop
                                    aria-hidden="true"
                                    as="span"
                                    className="absolute top-1/2 left-1/2 m-[-3.75cqw] size-[7.5cqw] rounded-full bg-[rgba(255,255,255,.92)] min-[901px]:m-[-1.5cqw] min-[901px]:size-[3cqw]"
                                    play="ALBUM_PLAY"
                                >
                                    <span className="absolute top-[29%] left-[39%] border-y-[1.5cqw] border-l-[2.4cqw] border-y-transparent border-l-[#e8606b] min-[901px]:border-y-[.62cqw] min-[901px]:border-l-[.95cqw]" />
                                </FeedLoop>
                            )}
                        </div>
                    ))}
                </div>
            </FeedLoop>
        </FeedScene>
    );
}
