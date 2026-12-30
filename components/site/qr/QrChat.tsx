import { getTranslations } from 'next-intl/server';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { QrAppIcon } from '@/components/site/qr/QrAppIcons';
import { QrGuestPhoto } from '@/components/site/qr/QrGuestPhoto';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { CHAT_LINK_PRESS, CHAT_MESSAGE, CHAT_TAP, PAGE_OPENS, PAGE_TAP } from '@/lib/site/motion/qr';
import { qrPicture } from '@/lib/site/qr';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

const TAP = 'absolute z-3 size-7 rounded-full bg-[rgba(232,85,127,.35)] shadow-[0_0_0_2px_#fff,0_0_0_4px_rgba(232,85,127,.75)] min-[901px]:size-8.5';

// A guest's phone: the link comes in a chat, a tap opens the upload page over it.
export async function QrChat({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.collection' });
    const page = siteScreen('qr-choices', locale);

    return (
        <div className="absolute top-[24cqw] left-[4cqw] h-[84.5cqw] w-[42cqw] rounded-[7cqw] bg-[#15131a] p-[1.5cqw] shadow-[0_34px_60px_-28px_rgba(50,40,50,.7),0_0_0_2px_#cfd0da] min-[901px]:top-[2.4cqw] min-[901px]:left-[37.6cqw] min-[901px]:h-[41.7cqw] min-[901px]:w-[20.6cqw] min-[901px]:rounded-[3.4cqw] min-[901px]:p-[.6cqw]">
            <div className="relative size-full overflow-hidden rounded-[5.7cqw] bg-[#f4f2fc] min-[901px]:rounded-[2.9cqw]">
                {/* Chat, behind the page it ends on */}
                <div aria-hidden="true">
                    <div className="flex items-center gap-1.5 bg-white px-2.25 pt-4 pb-1.75 shadow-[0_1px_0_#ece9f5] min-[901px]:gap-2 min-[901px]:px-3 min-[901px]:pt-6.5 min-[901px]:pb-2.5">
                        <QrGuestPhoto alt={t('album.pictures.dance')} className="size-6 rounded-full min-[901px]:size-7.5" picture="guest-dance" />
                        <b className="flex-1 text-[min(11px,2.96cqw)] leading-[1.2] text-[#1d1d1f] min-[901px]:text-[12.5px]">{t('album.couple')}</b>
                        <QrAppIcon app="Viber" className="size-4.25 text-[#7360f2] min-[901px]:size-5" />
                    </div>
                    <span className="mx-auto mt-2 mb-1.75 block w-max rounded-full bg-[#7a5fe0] px-3 py-1.25 text-[min(11px,2.96cqw)] leading-none font-bold text-white min-[901px]:mt-3.5 min-[901px]:mb-3 min-[901px]:text-[12px]">
                        {t('dayAfter.time')}
                    </span>
                    <span className="mr-2 mb-1.75 ml-4.5 block rounded-[15px_15px_5px_15px] bg-[#e4defd] px-2 py-1.5 text-[min(10.5px,2.82cqw)] leading-[1.3] text-[#2b2725] min-[901px]:mr-2.5 min-[901px]:mb-2.5 min-[901px]:ml-auto min-[901px]:w-max min-[901px]:max-w-4/5 min-[901px]:px-2.75 min-[901px]:py-2 min-[901px]:text-[12.5px] min-[901px]:max-[1080px]:max-w-none min-[901px]:max-[1080px]:text-[11.5px] min-[901px]:max-[1080px]:whitespace-nowrap">
                        {t('dayAfter.reply')}
                    </span>
                    <Loop
                        className="mx-1.75 origin-bottom-left rounded-[16px_16px_16px_5px] bg-white p-1.75 shadow-[0_8px_18px_-12px_rgba(50,40,90,.5)] min-[901px]:mr-5.5 min-[901px]:ml-2.5 min-[901px]:p-2.5 min-[901px]:max-[1080px]:mr-3 min-[901px]:max-[1080px]:p-2"
                        move={CHAT_MESSAGE}
                    >
                        <p className="mx-px mb-1.5 text-[min(11px,2.96cqw)] leading-[1.35] text-[#2b2725] min-[901px]:mx-0.5 min-[901px]:mb-2.25 min-[901px]:text-[12.5px] min-[901px]:max-[1080px]:text-[11.5px]">
                            {t('dayAfter.message')}
                        </p>
                        <Loop className="relative rounded-[11px] bg-[#fff1ee]" move={CHAT_LINK_PRESS}>
                            <ProtectedImage
                                alt={t('album.pictures.dance')}
                                className="aspect-[1/.44] h-auto w-full rounded-t-[11px] object-cover object-[50%_35%] min-[901px]:aspect-[1/.62] min-[901px]:max-[1080px]:aspect-[1/.52]"
                                height={664}
                                loading="lazy"
                                sizes="(max-width: 900px) 45vw, 310px"
                                src={qrPicture('guest-dance')}
                                width={612}
                            />
                            <b
                                className={cn(
                                    SITE_SERIF,
                                    'block px-1.5 pt-1.5 pb-0.5 text-[min(10.5px,2.82cqw)] leading-[1.15] font-normal whitespace-nowrap min-[901px]:px-2.25 min-[901px]:pt-2 min-[901px]:text-[14.5px] min-[901px]:whitespace-normal min-[901px]:max-[1080px]:text-[12.5px] min-[901px]:max-[1080px]:whitespace-nowrap',
                                )}
                            >
                                {t('album.couple')}
                            </b>
                            <small className="block px-1.5 pb-1.75 text-[min(9.3px,2.5cqw)] leading-[1.2] font-semibold whitespace-nowrap text-[#d9504f] min-[901px]:px-2.25 min-[901px]:pb-2.25 min-[901px]:text-[11px] min-[901px]:whitespace-normal">
                                {t('dayAfter.upload')}
                            </small>
                            <Loop className={cn(TAP, 'top-[62%] left-[62%]')} move={CHAT_TAP} />
                        </Loop>
                    </Loop>
                </div>
                {/* The page the link opens */}
                <Loop className="absolute inset-0 overflow-hidden rounded-[inherit] bg-white" move={PAGE_OPENS}>
                    <ProtectedImage
                        alt={t('dayAfter.page')}
                        className="size-full object-cover object-top"
                        height={page.height}
                        loading="lazy"
                        sizes="(max-width: 900px) 40vw, 200px"
                        src={page.src}
                        width={page.width}
                    />
                    <Loop aria-hidden="true" className={cn(TAP, 'top-[22.5%] left-[46%]')} move={PAGE_TAP} />
                </Loop>
            </div>
        </div>
    );
}
