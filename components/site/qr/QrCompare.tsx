import { getTranslations } from 'next-intl/server';

import { QrCompareIcon, type QrCompareRow } from '@/components/site/qr/QrCompareIcons';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { COMPARE_TICK_MOVES } from '@/lib/site/motion/qr';
import { cn } from '@/lib/utils';

// A basic service and StoryWall, row by row: yes, no, or a few words.
const ROWS: readonly { row: QrCompareRow; basic: boolean | 'onlineBasic' | 'wishbookBasic'; ours: true | 'online' | 'wishbook' }[] = [
    { row: 'uploads', basic: true, ours: true },
    { row: 'noApp', basic: true, ours: true },
    { row: 'quality', basic: true, ours: true },
    { row: 'online', basic: 'onlineBasic', ours: 'online' },
    { row: 'invitation', basic: false, ours: true },
    { row: 'rsvp', basic: false, ours: true },
    { row: 'feed', basic: false, ours: true },
    { row: 'wishbook', basic: 'wishbookBasic', ours: 'wishbook' },
];

const CELL = 'h-16.5 border-t border-[rgba(120,80,60,.12)] p-0 min-[901px]:h-15.5';
const VALUE = 'inline-block max-w-37.5';

export async function QrCompare({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.compare' });

    return (
        <section aria-label={t('label')} className="pt-5 pb-16 min-[901px]:pt-9 min-[901px]:pb-22.5" id="sygkrisi">
            <div className={cn(SITE_WRAP, 'max-[900px]:w-full')}>
                {/* Heading */}
                <SiteSectionHead
                    className="max-w-245"
                    intro={t('intro')}
                    size="product"
                    title={t.rich('title', { g: (chunks) => <SiteGradient block>{chunks}</SiteGradient> })}
                />
                {/* Table, with our column on a coloured strip */}
                <div className="px-3 pt-2 min-[901px]:px-0 min-[901px]:pt-3.5">
                    <SiteMotion className="relative mx-auto max-w-235">
                        <div
                            aria-hidden="true"
                            className="absolute -inset-y-3.5 right-1.25 w-[29%] rounded-[22px] bg-[linear-gradient(170deg,#ffe9e8_0%,#fff3dd_100%)] min-[901px]:-inset-y-5 min-[901px]:right-4.5 min-[901px]:w-[26%] min-[901px]:rounded-[30px]"
                        />
                        <table className="relative w-full table-fixed border-collapse">
                            <colgroup>
                                <col />
                                <col className="w-[21%] min-[901px]:w-[22%]" />
                                <col className="w-[30.5%] min-[901px]:w-[28%]" />
                            </colgroup>
                            <thead>
                                <tr className="h-15.5 text-center text-[11.5px] leading-[1.2] tracking-[.04em] text-[#77706a] uppercase min-[901px]:h-19.5 min-[901px]:text-[13.5px] min-[901px]:tracking-[.09em]">
                                    <th className="p-0" scope="col">
                                        <span className="sr-only">{t('feature')}</span>
                                    </th>
                                    <th className="p-0 font-bold" scope="col">
                                        {t('basic')}
                                    </th>
                                    <th className="p-0 pr-1.25 min-[901px]:pr-4.5" scope="col">
                                        <span
                                            className={cn(
                                                SITE_SERIF,
                                                'inline-block rounded-full bg-[linear-gradient(100deg,#ff7480,#ffab57)] px-2.75 py-2.25 text-[17px] leading-none font-normal tracking-normal text-white normal-case shadow-[0_12px_20px_-12px_#ff7480] min-[901px]:px-5.5 min-[901px]:py-3 min-[901px]:text-[23px]',
                                            )}
                                        >
                                            StoryWall
                                        </span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="text-center text-[12.5px] leading-[1.25] min-[901px]:text-[15px] min-[901px]:leading-[1.3]">
                                {ROWS.map(({ row, basic, ours }, index) => (
                                    <tr key={row}>
                                        <th className={cn(CELL, 'text-left font-normal min-[901px]:pl-1.5')} scope="row">
                                            <QrCompareIcon row={row} />
                                            <b
                                                className={cn(
                                                    SITE_SERIF,
                                                    'inline-block max-w-[calc(100%-42px)] align-middle text-[15.5px] leading-[1.18] font-normal text-[#141414] min-[901px]:max-w-[calc(100%-62px)] min-[901px]:text-[21px] min-[901px]:leading-[1.2]',
                                                )}
                                            >
                                                {t(`rows.${row}`)}
                                            </b>
                                        </th>
                                        <td className={cn(CELL, 'text-[#77706a]')}>
                                            {basic === true && (
                                                <>
                                                    <span className="inline-grid size-7 place-items-center rounded-full bg-[#eef0ec] align-middle text-[#8b958c] min-[901px]:size-8.5">
                                                        <Tick />
                                                    </span>
                                                    <span className="sr-only">{t('yes')}</span>
                                                </>
                                            )}
                                            {basic === false && (
                                                <>
                                                    <span
                                                        aria-hidden="true"
                                                        className="inline-block h-[2.5px] w-5 rounded-[2px] bg-[#cbbfb7] align-middle"
                                                    />
                                                    <span className="sr-only">{t('no')}</span>
                                                </>
                                            )}
                                            {typeof basic === 'string' && <span className={VALUE}>{t(`values.${basic}`)}</span>}
                                        </td>
                                        <td className={cn(CELL, 'pr-2.25 pl-1 font-bold text-[#1b8a53] min-[901px]:pr-4.5 min-[901px]:pl-0')}>
                                            {ours === true ? (
                                                <>
                                                    <Loop
                                                        as="span"
                                                        className="inline-grid size-8.25 place-items-center rounded-full bg-[#1fa968] align-middle text-white shadow-[0_10px_16px_-9px_#1fa968] min-[901px]:size-9.5"
                                                        move={COMPARE_TICK_MOVES[index]}
                                                    >
                                                        <Tick />
                                                    </Loop>
                                                    <span className="sr-only">{t('yes')}</span>
                                                </>
                                            ) : (
                                                <span className={VALUE}>{t(`values.${ours}`)}</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </SiteMotion>
                </div>
            </div>
        </section>
    );
}

function Tick() {
    return (
        <svg
            aria-hidden="true"
            className="size-4.25 fill-none stroke-current stroke-[2.8] [stroke-linecap:round] [stroke-linejoin:round] min-[901px]:size-5.25"
            viewBox="0 0 24 24"
        >
            <path d="M6 12.5l4 4L18 8" />
        </svg>
    );
}
