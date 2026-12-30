import { getTranslations } from 'next-intl/server';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { SITE_FOCUS, SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import type { EventTypeConvention } from '@/lib/api/types';
import { EVENT_FRAME, eventRingMove } from '@/lib/site/motion/qr';
import { type QrEventKey, qrEventTiles } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

const TILE = 'group block h-[calc(29cqw+50px)] w-[29cqw] text-center min-[901px]:h-[calc(16.4cqw+46px)] min-[901px]:w-[16.4cqw]';

const PICTURE_PLACE: Partial<Record<QrEventKey, string>> = { WEDDING: 'object-[50%_45%]', BAPTISM: 'object-[50%_40%]' };

// Where the finder frame stops: over each circle, four in a row on a computer and two by two on a phone.
const FRAME_STOPS =
    '[--x0:18.5cqw] [--x1:52.5cqw] [--x2:18.5cqw] [--x3:52.5cqw] [--y0:0px] [--y1:0px] [--y2:calc(29cqw+50px)] [--y3:calc(29cqw+50px)] min-[901px]:[--x0:10.45cqw] min-[901px]:[--x1:31.35cqw] min-[901px]:[--x2:52.25cqw] min-[901px]:[--x3:73.15cqw] min-[901px]:[--y2:0px] min-[901px]:[--y3:0px]';

export async function QrEvents({ live, locale }: { live: readonly EventTypeConvention[]; locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.events' });

    return (
        <section aria-label={t('label')} className="pt-13 pb-5 min-[901px]:pt-21 min-[901px]:pb-7.5" id="ekdiloseis">
            <div className={cn(SITE_WRAP, 'max-[900px]:w-full')}>
                {/* Heading */}
                <SiteSectionHead
                    className="max-w-none min-[901px]:mb-7 [&>p]:max-w-none"
                    intro={t('intro')}
                    size="product"
                    title={t.rich('title', { g: (chunks) => <SiteGradient block>{chunks}</SiteGradient> })}
                />
                {/* Event types, with a finder frame going over them */}
                <div className="[container-type:inline-size] mx-5 min-[901px]:mx-auto min-[901px]:max-w-235">
                    <SiteMotion className="relative">
                        <ul className="mx-auto flex w-[63cqw] flex-wrap gap-x-[5cqw] min-[901px]:w-auto min-[901px]:justify-center min-[901px]:gap-x-[4.5cqw]">
                            {qrEventTiles(locale, live).map(({ key, src, href }, index) => {
                                const tile = (
                                    <>
                                        <Loop
                                            className="aspect-square w-full rounded-full bg-[linear-gradient(135deg,#ffb45c,#ff6b7d_55%,#c58bff)] p-0.75 min-[901px]:p-1"
                                            move={eventRingMove(index)}
                                        >
                                            <ProtectedImage
                                                alt={t(`pictures.${key}`)}
                                                className={cn(
                                                    'size-full rounded-full border-3 border-white object-cover min-[901px]:border-4',
                                                    PICTURE_PLACE[key],
                                                )}
                                                height={640}
                                                loading="lazy"
                                                sizes="(max-width: 900px) 29vw, 155px"
                                                src={src}
                                                width={640}
                                            />
                                        </Loop>
                                        <b
                                            className={cn(
                                                SITE_SERIF,
                                                'mt-3 flex justify-center text-[18px] leading-[1.1] font-normal whitespace-nowrap min-[901px]:mt-4 min-[901px]:text-[23px] min-[901px]:max-[1080px]:text-[21px]',
                                                href && 'group-hover:text-[#e8615f]',
                                            )}
                                        >
                                            {t(`names.${key}`)}
                                        </b>
                                    </>
                                );
                                return (
                                    <li key={key}>
                                        {href ? (
                                            <a className={cn(TILE, SITE_FOCUS)} href={href}>
                                                {tile}
                                            </a>
                                        ) : (
                                            <div className={TILE}>{tile}</div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                        <Loop
                            aria-hidden="true"
                            className={cn(
                                'pointer-events-none absolute top-0 left-0 z-3 aspect-square w-[29cqw] min-[901px]:w-[16.4cqw]',
                                FRAME_STOPS,
                            )}
                            move={EVENT_FRAME}
                        >
                            <svg
                                className="size-full overflow-visible [stroke-width:4] drop-shadow-[0_0_5px_rgba(34,197,94,.55)] min-[901px]:[stroke-width:4.5]"
                                fill="none"
                                stroke="#2fd673"
                                strokeLinecap="round"
                                viewBox="0 0 100 100"
                            >
                                <path
                                    d="M2 20V8Q2 2 8 2H20M80 2H92Q98 2 98 8V20M98 80V92Q98 98 92 98H80M20 98H8Q2 98 2 92V80"
                                    vectorEffect="non-scaling-stroke"
                                />
                            </svg>
                        </Loop>
                    </SiteMotion>
                </div>
                {/* More event types */}
                <p className="mt-2.5 px-6 text-center text-[17px] leading-[1.45] text-[#6b625c] min-[901px]:px-0 min-[901px]:leading-[1.55]">
                    {t('more')}
                </p>
            </div>
        </section>
    );
}
