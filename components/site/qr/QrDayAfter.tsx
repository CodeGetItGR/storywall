import { getTranslations } from 'next-intl/server';

import { QrAlbum, type QrAlbumPhoto } from '@/components/site/qr/QrAlbum';
import { QrChat } from '@/components/site/qr/QrChat';
import { QrDashes } from '@/components/site/qr/QrDashes';
import { QrFlyingPhoto } from '@/components/site/qr/QrFlyingPhoto';
import { QrLinkCard } from '@/components/site/qr/QrLinkCard';
import { QrPanel } from '@/components/site/qr/QrPanel';
import { QrToast } from '@/components/site/qr/QrToast';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { Locale } from '@/i18n/config';
import { LATE_ARRIVAL_MOVES, LATE_PHOTO_MOVES, LATE_TOAST, LINK_BUBBLE } from '@/lib/site/motion/qr';
import { cn } from '@/lib/utils';

const PHOTOS: readonly QrAlbumPhoto[] = [
    { picture: 'album-dress', alt: 'dress', onPhone: false },
    { picture: 'album-earring', alt: 'earring' },
    { picture: 'guest-church', alt: 'church', onPhone: false },
    { picture: 'album-crowd', alt: 'crowd', move: LATE_ARRIVAL_MOVES[0] },
    { picture: 'guest-arrival', alt: 'arrival', onPhone: false },
    { picture: 'album-evening', alt: 'evening', move: LATE_ARRIVAL_MOVES[1] },
    { picture: 'guest-dance', alt: 'dance', onPhone: false },
    { picture: 'album-seaside', alt: 'seaside', move: LATE_ARRIVAL_MOVES[2] },
    { picture: 'guest-party', alt: 'party', onPhone: false },
];

// The three photos that arrive late, from the guest's phone into the album.
const LATE: readonly { alt: QrAlbumPhoto['alt']; picture: string; way: string }[] = [
    {
        picture: 'album-crowd',
        alt: 'crowd',
        way: '[--ar:-8deg] [--bx:75.8cqw] [--by:51cqw] min-[901px]:[--bx:67.3cqw] min-[901px]:[--by:21.6cqw]',
    },
    {
        picture: 'album-evening',
        alt: 'evening',
        way: '[--ar:6deg] [--bx:55cqw] [--by:71.8cqw] min-[901px]:[--bx:87.9cqw] min-[901px]:[--by:21.6cqw]',
    },
    {
        picture: 'album-seaside',
        alt: 'seaside',
        way: '[--ar:-4deg] [--bx:75.8cqw] [--by:71.8cqw] min-[901px]:[--bx:77.6cqw] min-[901px]:[--by:31.9cqw]',
    },
];

// The second way: the link goes out the day after, and the photos left on the phones come in.
export async function QrDayAfter({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.collection' });

    return (
        <QrPanel number={2} text={t.rich('dayAfter.text', { b: (chunks) => <b>{chunks}</b> })} title={t('dayAfter.title')}>
            <div className="[container-type:inline-size] mx-auto max-w-252.5">
                <SiteMotion className="relative aspect-[100/111] min-[901px]:aspect-[100/48]">
                    {/* Lines between the pieces */}
                    <QrDashes className="text-[#9a80ec]" left={29.67} length={6.66} top={23.2} />
                    <QrDashes className="text-[#9a80ec]" left={59.67} length={5.46} top={23.2} />
                    <svg
                        aria-hidden="true"
                        className="absolute inset-0 w-full fill-none stroke-[#9a80ec] stroke-[.8] [stroke-linecap:round] min-[901px]:hidden"
                        strokeDasharray="1.8 2"
                        viewBox="0 0 100 111"
                    >
                        <path d="M25 18.5V23.5M47.5 66H51.5" />
                    </svg>
                    {/* The link */}
                    <QrLinkCard locale={locale} />
                    {/* The guest's phone */}
                    <QrChat locale={locale} />
                    {/* The album */}
                    <QrAlbum
                        className="top-[36cqw] left-[52cqw] w-[46cqw] min-[901px]:top-[3cqw]"
                        gridClassName="grid-cols-2"
                        headClassName="h-[12cqw]"
                        locale={locale}
                        photos={PHOTOS}
                    >
                        <QrToast
                            className="right-0 -bottom-8.5 left-0 rounded-[18px] leading-[1.25] min-[901px]:right-auto min-[901px]:rounded-full min-[901px]:leading-[1.2]"
                            face="face-kate"
                            move={LATE_TOAST}
                        >
                            {t.rich('dayAfter.toast', { b: (chunks) => <b>{chunks}</b> })}
                        </QrToast>
                    </QrAlbum>
                    {/* The link and the late photos on their way */}
                    <Loop
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 left-0 z-6 rounded-[14px_14px_4px_14px] bg-[linear-gradient(120deg,#7a5fe0,#a98bf5)] px-3.25 py-2.25 text-[min(13px,3.49cqw)] leading-none font-bold whitespace-nowrap text-white shadow-[0_12px_22px_-10px_rgba(110,80,210,.7)] [--mx:62cqw] [--my:9cqw] [--nx:25cqw] [--ny:52cqw] min-[901px]:text-[13px] min-[901px]:[--mx:22.8cqw] min-[901px]:[--my:20.5cqw] min-[901px]:[--nx:47.9cqw] min-[901px]:[--ny:14.91cqw]"
                        move={LINK_BUBBLE}
                    >
                        {t('dayAfter.link')}
                    </Loop>
                    {LATE.map(({ alt, picture, way }, index) => (
                        <QrFlyingPhoto
                            alt={t(`album.pictures.${alt}`)}
                            className={cn('w-[19.2cqw] [--ax:15.4cqw] [--ay:48.4cqw] min-[901px]:[--ax:43.2cqw] min-[901px]:[--ay:15.21cqw]', way)}
                            key={picture}
                            move={LATE_PHOTO_MOVES[index]}
                            picture={picture}
                        />
                    ))}
                </SiteMotion>
            </div>
        </QrPanel>
    );
}
