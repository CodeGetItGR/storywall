import { getTranslations } from 'next-intl/server';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { QrAlbum, type QrAlbumPhoto } from '@/components/site/qr/QrAlbum';
import { QrDashes } from '@/components/site/qr/QrDashes';
import { QrFlyingPhoto } from '@/components/site/qr/QrFlyingPhoto';
import { type QrGuest, QrGuestPhone } from '@/components/site/qr/QrGuestPhone';
import { QrPanel } from '@/components/site/qr/QrPanel';
import { QrToast } from '@/components/site/qr/QrToast';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { CODE_PULSE, CODE_RING, GUEST_ARRIVAL_MOVES, GUEST_PHOTO_MOVES, PARTY_TOASTS } from '@/lib/site/motion/qr';
import { qrPicture } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

// Each guest: their phone, the tag on it, and their photo's way (from the phone, through the code, into the album).
// Places are the board's; the ones without a prefix are a phone's.
const GUESTS = [
    {
        picture: 'guest-church',
        face: 'face-anna',
        phone: 'top-[3cqw] left-[2.5cqw] [--r:-4deg] min-[901px]:top-[8.6cqw] min-[901px]:left-[1.2cqw] min-[901px]:[--r:-7deg]',
        way: '[--ar:-4deg] [--ax:5.03cqw] [--ay:16.03cqw] [--bx:59.53cqw] [--by:70cqw] min-[901px]:[--ar:-7deg] min-[901px]:[--ax:3.7cqw] min-[901px]:[--ay:18.4cqw] min-[901px]:[--bx:87.9cqw] min-[901px]:[--by:9.9cqw]',
    },
    {
        picture: 'guest-arrival',
        face: 'face-george',
        phone: 'top-[1cqw] left-[27cqw] [--r:2deg] min-[901px]:top-[5.2cqw] min-[901px]:left-[11.6cqw] min-[901px]:[--r:3deg]',
        tag: 'min-[901px]:-top-5.5 min-[901px]:bottom-auto',
        way: '[--ar:2deg] [--ax:29.53cqw] [--ay:14.03cqw] [--bx:78.07cqw] [--by:70cqw] min-[901px]:[--ar:3deg] min-[901px]:[--ax:14.1cqw] min-[901px]:[--ay:15cqw] min-[901px]:[--bx:67.3cqw] min-[901px]:[--by:20.2cqw]',
    },
    {
        picture: 'guest-dance',
        face: 'face-nick',
        phone: 'z-2 top-[3cqw] left-[51cqw] [--r:-2deg] min-[901px]:top-[9.4cqw] min-[901px]:left-[21.2cqw] min-[901px]:[--r:-2.5deg]',
        way: '[--ar:-2deg] [--ax:53.53cqw] [--ay:16.03cqw] [--bx:59.53cqw] [--by:88.53cqw] min-[901px]:[--ar:-2.5deg] min-[901px]:[--ax:23.7cqw] min-[901px]:[--ay:19.2cqw] min-[901px]:[--bx:87.9cqw] min-[901px]:[--by:20.2cqw]',
    },
    {
        picture: 'guest-party',
        face: 'face-kate',
        phone: 'top-[1cqw] left-[75.5cqw] [--r:4deg] min-[901px]:top-[5.6cqw] min-[901px]:left-[32.3cqw] min-[901px]:[--r:6deg]',
        tag: 'min-[901px]:-top-5.5 min-[901px]:bottom-auto min-[901px]:left-[42%]',
        way: '[--ar:4deg] [--ax:78.03cqw] [--ay:14.03cqw] [--bx:78.07cqw] [--by:88.53cqw] min-[901px]:[--ar:6deg] min-[901px]:[--ax:34.8cqw] min-[901px]:[--ay:15.4cqw] min-[901px]:[--bx:67.3cqw] min-[901px]:[--by:30.5cqw]',
    },
];
const AT_CODE = '[--qx:8.53cqw] [--qy:69.53cqw] min-[901px]:[--qx:51.3cqw] min-[901px]:[--qy:15.61cqw]';

const PHOTOS: readonly QrAlbumPhoto[] = [
    { picture: 'album-dress', alt: 'dress' },
    { picture: 'album-earring', alt: 'earring', onPhone: false },
    { picture: 'guest-church', alt: 'church', move: GUEST_ARRIVAL_MOVES[0] },
    { picture: 'guest-arrival', alt: 'arrival', move: GUEST_ARRIVAL_MOVES[1] },
    { picture: 'album-table', alt: 'table', isVideo: true },
    { picture: 'guest-dance', alt: 'dance', move: GUEST_ARRIVAL_MOVES[2] },
    { picture: 'guest-party', alt: 'party', move: GUEST_ARRIVAL_MOVES[3] },
    { picture: 'album-crowd', alt: 'crowd', onPhone: false },
    { picture: 'album-seaside', alt: 'seaside', onPhone: false },
];

const TOAST_FACES = ['face-nick', 'face-kate'];

// The first way: four guests, one code on the table, one album.
export async function QrOnTheDay({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.collection' });
    const guests = t.raw('onTheDay.guests') as QrGuest[];

    return (
        <QrPanel number={1} text={t.rich('onTheDay.text', { b: (chunks) => <b>{chunks}</b> })} title={t('onTheDay.title')}>
            <div className="[container-type:inline-size] mx-auto max-w-252.5">
                <SiteMotion className="relative aspect-[100/114] min-[901px]:aspect-[100/46.5]">
                    {/* Lines between the pieces */}
                    <QrDashes className="text-[#f2917a]" left={46.27} length={2.86} top={22.2} />
                    <QrDashes className="text-[#f2917a]" left={62.87} length={2.86} top={22.2} />
                    <svg
                        aria-hidden="true"
                        className="absolute inset-0 w-full fill-none stroke-[#f2917a] stroke-[.8] [stroke-linecap:round] min-[901px]:hidden"
                        strokeDasharray="1.8 2"
                        viewBox="0 0 100 114"
                    >
                        <path d="M17 51.5V61M33.5 82H37.5" />
                    </svg>
                    {/* Guests' phones */}
                    {GUESTS.map(({ picture, face, phone, tag }, index) => (
                        <QrGuestPhone
                            className={phone}
                            face={face}
                            guest={guests[index]}
                            index={index}
                            key={picture}
                            photosWord={t('onTheDay.photos')}
                            picture={picture}
                            tagClassName={tag}
                        />
                    ))}
                    {/* The code */}
                    <Loop
                        className="absolute top-[62cqw] left-[2cqw] z-3 flex h-[40cqw] w-[30cqw] flex-col items-center justify-center rounded-[20px] bg-white text-center shadow-[0_22px_40px_-20px_rgba(90,40,50,.55)] min-[901px]:top-[12.5cqw] min-[901px]:left-[49cqw] min-[901px]:h-[18.6cqw] min-[901px]:w-[14cqw] min-[901px]:rounded-[24px]"
                        move={CODE_PULSE}
                    >
                        <ProtectedImage
                            alt={t('onTheDay.qrAlt')}
                            className="mb-1 h-auto w-[78%] min-[901px]:w-[76%]"
                            height={480}
                            loading="lazy"
                            sizes="(max-width: 900px) 25vw, 110px"
                            src={qrPicture('qr-code')}
                            width={480}
                        />
                        <b
                            className={cn(
                                SITE_SERIF,
                                'text-[min(17px,4.57cqw)] leading-[1.1] font-normal min-[901px]:text-[19px] min-[901px]:max-[1080px]:text-[17px]',
                            )}
                        >
                            {t('onTheDay.qr')}
                        </b>
                        <small className="mt-0.75 text-[min(11.5px,3.09cqw)] leading-[1.2] font-semibold text-[#d9504f] min-[901px]:text-[12px] min-[901px]:max-[1080px]:text-[11px]">
                            {t('onTheDay.qrNote')}
                        </small>
                        <Loop aria-hidden="true" className="absolute inset-0 rounded-[inherit] shadow-[0_0_0_4px_#2fd673]" move={CODE_RING} />
                    </Loop>
                    {/* The album */}
                    <QrAlbum
                        className="top-[56cqw] left-[38cqw] w-[60cqw] min-[901px]:top-[1.6cqw]"
                        gridClassName="grid-cols-3"
                        headClassName="h-[11cqw]"
                        locale={locale}
                        photos={PHOTOS}
                    >
                        {PARTY_TOASTS.map((move, index) => (
                            <QrToast
                                className="-right-1 -bottom-4.75 whitespace-nowrap min-[901px]:right-auto"
                                face={TOAST_FACES[index]}
                                key={TOAST_FACES[index]}
                                move={move}
                            >
                                {t.rich(`onTheDay.toasts.${index}`, { b: (chunks) => <b>{chunks}</b> })}
                            </QrToast>
                        ))}
                    </QrAlbum>
                    {/* Photos on their way */}
                    {GUESTS.map(({ picture, way }, index) => (
                        <QrFlyingPhoto
                            alt={guests[index].alt}
                            className={cn('w-[16.93cqw]', AT_CODE, way)}
                            key={picture}
                            move={GUEST_PHOTO_MOVES[index]}
                            picture={picture}
                        />
                    ))}
                </SiteMotion>
            </div>
        </QrPanel>
    );
}
