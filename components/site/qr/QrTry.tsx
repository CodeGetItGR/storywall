import { getTranslations } from 'next-intl/server';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import type { QrAlbumPhoto } from '@/components/site/qr/QrAlbum';
import { QrGuestPhoto } from '@/components/site/qr/QrGuestPhoto';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SitePhone } from '@/components/site/shared/SitePhone';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import { TRY_CODE, TRY_FRAME, TRY_PHONE, TRY_PHOTO_MOVES, TRY_SCAN } from '@/lib/site/motion/qr';
import { QR_GUEST_PAGE_HREF, qrPicture } from '@/lib/site/qr';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

// The photos that fly from the code into the phone: where each one turns.
const PHOTOS: readonly { alt: QrAlbumPhoto['alt']; picture: string; turn: string }[] = [
    { picture: 'guest-church', alt: 'church', turn: '[--zr:-12deg] [--zx:-62px] [--zy:-104px] min-[901px]:[--zx:-96px] min-[901px]:[--zy:-130px]' },
    { picture: 'guest-arrival', alt: 'arrival', turn: '[--zr:7deg] [--zx:-20px] [--zy:-122px] min-[901px]:[--zx:-36px] min-[901px]:[--zy:-160px]' },
    { picture: 'guest-party', alt: 'party', turn: '[--zr:-5deg] [--zx:-56px] [--zy:-150px] min-[901px]:[--zx:-78px] min-[901px]:[--zy:-196px]' },
    { picture: 'album-crowd', alt: 'crowd', turn: '[--zr:10deg] [--zx:-14px] [--zy:-168px] min-[901px]:[--zx:-14px] min-[901px]:[--zy:-218px]' },
];

// The code's place and the phone's, for the photos between them.
const WAY =
    '[--qx:78px] [--qy:284px] [--tx:102px] [--ty:130px] min-[901px]:[--qx:88px] min-[901px]:[--qy:276px] min-[901px]:[--tx:186px] min-[901px]:[--ty:105px] min-[901px]:max-[1080px]:[--qx:72px] min-[901px]:max-[1080px]:[--tx:142px]';

export async function QrTry({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.tryIt' });
    const photo = await getTranslations({ locale, namespace: 'SiteQr.collection.album.pictures' });

    return (
        <section aria-label={t('label')} className="pt-5 pb-31 min-[901px]:pt-17.5 min-[901px]:pb-35" id="dokimase">
            <div
                className={cn(
                    SITE_WRAP,
                    'rounded-[30px] bg-[linear-gradient(120deg,#fff2dc_0%,#ffecec_60%,#fbe9fb_100%)] pt-11.5 text-center max-[900px]:w-[calc(100%-24px)] min-[901px]:grid min-[901px]:min-h-117.5 min-[901px]:grid-cols-[minmax(0,1fr)_470px] min-[901px]:items-center min-[901px]:gap-5 min-[901px]:rounded-[36px] min-[901px]:pt-0 min-[901px]:pr-7.5 min-[901px]:pl-16 min-[901px]:text-left min-[901px]:max-[1080px]:grid-cols-[minmax(0,1fr)_430px] min-[901px]:max-[1080px]:pr-3.5 min-[901px]:max-[1080px]:pl-10',
                )}
            >
                {/* Words */}
                <div className="px-5 min-[901px]:px-0">
                    <p className="mb-4 text-[12px] leading-none font-bold tracking-[.16em] text-[#e8615f] uppercase">{t('eyebrow')}</p>
                    <h2
                        className={cn(
                            SITE_SERIF,
                            'mb-4 text-[38px] leading-[1.08] font-normal tracking-[-.01em] text-balance min-[901px]:text-[clamp(34px,4vw,48px)]',
                        )}
                    >
                        {t.rich('title', { g: (chunks) => <SiteGradient block>{chunks}</SiteGradient> })}
                    </h2>
                    <p className="mb-7 max-w-107.5 text-[18px] text-[#444] max-[900px]:hidden">{t('scan')}</p>
                    <p className="mx-auto mb-6 max-w-107.5 text-[17px] text-[#444] min-[901px]:hidden">{t('tap')}</p>
                    <SiteButton
                        arrow
                        spark
                        {...landingClickAttributes({ event: 'demo', placement: 'demo' })}
                        href={QR_GUEST_PAGE_HREF}
                        size="product"
                        variant="primary"
                    >
                        {t('demo')}
                    </SiteButton>
                </div>
                {/* The code and the page it opens */}
                <SiteMotion
                    className={cn('relative mx-auto mt-7.5 h-102.5 w-80 max-w-full min-[901px]:mt-0 min-[901px]:h-117.5 min-[901px]:w-full', WAY)}
                >
                    <Loop
                        className="absolute top-px right-6.5 w-57 min-[901px]:-top-15 min-[901px]:right-9.5 min-[901px]:w-73 min-[901px]:max-[1080px]:right-10.5"
                        move={TRY_PHONE}
                    >
                        <SitePhone
                            alt={t('page')}
                            className="w-full"
                            screen={siteScreen('qr-choices', locale)}
                            sizes="(max-width: 900px) 215px, 275px"
                        />
                    </Loop>
                    {PHOTOS.map(({ alt, picture, turn }, index) => (
                        <Loop
                            aria-hidden="true"
                            className={cn(
                                'pointer-events-none absolute top-0 left-0 z-6 -m-4.75 size-9.5 overflow-hidden rounded-[9px] border-2 border-white shadow-[0_12px_20px_-8px_rgba(60,30,40,.55)] min-[901px]:-m-6.25 min-[901px]:size-12.5 min-[901px]:rounded-[12px] min-[901px]:border-3',
                                turn,
                            )}
                            key={picture}
                            move={TRY_PHOTO_MOVES[index]}
                        >
                            <QrGuestPhoto alt={photo(alt)} picture={picture} />
                        </Loop>
                    ))}
                    <div className="absolute top-44.5 -left-7 size-53 scale-70 min-[901px]:top-42.5 min-[901px]:-left-4.5 min-[901px]:scale-100 min-[901px]:max-[1080px]:-left-8.5">
                        <Loop
                            className="relative grid size-full place-items-center rounded-[27px] bg-white shadow-[0_30px_60px_-24px_rgba(120,50,60,.5)]"
                            move={TRY_CODE}
                        >
                            <ProtectedImage
                                alt={t('qr')}
                                className="size-49"
                                height={480}
                                loading="lazy"
                                sizes="196px"
                                src={qrPicture('qr-code')}
                                width={480}
                            />
                            <Loop
                                aria-hidden="true"
                                className="absolute inset-x-5 top-5 h-11 border-b-3 border-[#22c55e] bg-[linear-gradient(180deg,rgba(34,197,94,0),rgba(34,197,94,.26))]"
                                move={TRY_SCAN}
                            />
                            <Loop aria-hidden="true" className="absolute -inset-4.5" move={TRY_FRAME}>
                                <svg
                                    className="size-full overflow-visible fill-none stroke-[#22c55e] stroke-[3.2] drop-shadow-[0_0_6px_rgba(34,197,94,.7)] [stroke-linecap:round]"
                                    viewBox="0 0 100 100"
                                >
                                    <path d="M4 26V14A10 10 0 0 1 14 4H26M74 4H86A10 10 0 0 1 96 14V26M96 74V86A10 10 0 0 1 86 96H74M26 96H14A10 10 0 0 1 4 86V74" />
                                </svg>
                            </Loop>
                        </Loop>
                    </div>
                </SiteMotion>
            </div>
        </section>
    );
}
