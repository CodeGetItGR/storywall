import { getTranslations } from 'next-intl/server';

import { type QrApp, QrAppIcon } from '@/components/site/qr/QrAppIcons';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { LINK_SENT_MOVES } from '@/lib/site/motion/qr';
import { cn } from '@/lib/utils';

const APPS: readonly { app: QrApp; color: string }[] = [
    { app: 'Viber', color: '[--l:#7360f2]' },
    { app: 'Messenger', color: '[--l:#0866ff]' },
    { app: 'WhatsApp', color: '[--l:#1fb457]' },
];

// The event's link going out through three apps. On a phone: one row, with a green tick on each app.
export async function QrLinkCard({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.collection' });

    return (
        <div className="absolute top-0 left-[2cqw] flex h-[17.5cqw] w-[96cqw] items-center gap-2.5 rounded-[20px] bg-white pr-3.5 pl-2.5 shadow-[0_26px_50px_-28px_rgba(60,60,60,.5)] min-[901px]:top-[6cqw] min-[901px]:left-[.8cqw] min-[901px]:block min-[901px]:h-auto min-[901px]:w-[27.5cqw] min-[901px]:rounded-[26px] min-[901px]:p-5">
            {/* The link */}
            <div className="flex flex-1 items-center gap-2.25 border-[#f0eae5] min-[901px]:gap-3 min-[901px]:border-b min-[901px]:pb-4">
                <svg
                    aria-hidden="true"
                    className="size-9.5 flex-none rounded-[13px] bg-[linear-gradient(140deg,#a98bf5,#7a5fe0)] fill-none stroke-white stroke-[2.2] p-2 [stroke-linecap:round] [stroke-linejoin:round] min-[901px]:size-11.5 min-[901px]:rounded-[15px] min-[901px]:p-2.5"
                    viewBox="0 0 24 24"
                >
                    <path d="M10 14a4.5 4.5 0 0 0 6.5.4l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.5 1.5M14 10a4.5 4.5 0 0 0-6.5-.4l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5" />
                </svg>
                <p>
                    <b className={cn(SITE_SERIF, 'block text-[min(18px,4.84cqw)] leading-[1.1] font-normal min-[901px]:text-[21px]')}>
                        {t('dayAfter.link')}
                    </b>
                    <small className="mt-1 block text-[13px] leading-[1.2] text-[#8d857f] max-[900px]:hidden">{t('album.couple')}</small>
                </p>
            </div>
            {/* Where it is sent */}
            <ul className="flex gap-2.75 min-[901px]:mt-4 min-[901px]:grid min-[901px]:gap-2.5">
                {APPS.map(({ app, color }, index) => (
                    <li
                        className={cn('relative flex items-center text-[15.5px] leading-none font-semibold text-[#2b2725] min-[901px]:gap-3', color)}
                        key={app}
                    >
                        <span className="grid size-9.5 flex-none place-items-center rounded-[13px] bg-[color-mix(in_srgb,var(--l)_12%,#fff)] text-(--l) min-[901px]:size-10.5 min-[901px]:rounded-[14px]">
                            <QrAppIcon app={app} className="size-5.75 min-[901px]:size-6.25" />
                        </span>
                        <span className="max-[900px]:sr-only">{app}</span>
                        <Loop
                            as="span"
                            className="absolute -top-1.5 left-1/2 ml-1.75 grid size-5 place-items-center rounded-full bg-[#1fa968] text-[12px] leading-none font-bold text-white min-[901px]:static min-[901px]:ml-auto min-[901px]:block min-[901px]:size-auto min-[901px]:bg-transparent min-[901px]:text-[12.5px] min-[901px]:text-[#1b8a53]"
                            move={LINK_SENT_MOVES[index]}
                        >
                            <span className="max-[900px]:sr-only">{t('dayAfter.sent')}</span>
                            <span aria-hidden="true" className="min-[901px]:hidden">
                                ✓
                            </span>
                        </Loop>
                    </li>
                ))}
            </ul>
        </div>
    );
}
