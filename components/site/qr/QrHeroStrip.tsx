import { getTranslations } from 'next-intl/server';
import { Fragment } from 'react';

import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import { SlidingStrip } from '@/components/site/shared/SlidingStrip';
import { StripStar } from '@/components/site/shared/StripStar';
import type { Locale } from '@/i18n/config';
import type { EventTypeConvention } from '@/lib/api/types';
import { siteOccasionLinks } from '@/lib/site/links';
import { QR_STRIP_OCCASIONS } from '@/lib/site/qr';
import { cn } from '@/lib/utils';

const WORDS = 'text-[14.5px] leading-none font-bold uppercase';

// The white strip on the hero's edge: event types and what the QR code offers, in turns.
export async function QrHeroStrip({ live, locale }: { live: readonly EventTypeConvention[]; locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.hero.strip' });
    const links = siteOccasionLinks(locale, live);
    const features = t.raw('features') as string[];

    return (
        <div
            aria-label={t('label')}
            className="absolute -bottom-6.25 left-1/2 z-2 flex h-12.5 w-[min(898px,100%-40px)] -translate-x-1/2 items-center rounded-full bg-white px-2 shadow-[0_22px_34px_-18px_rgba(60,40,20,.28),0_2px_6px_rgba(0,0,0,.04)] min-[901px]:-bottom-7.5 min-[901px]:h-14.5"
            role="group"
        >
            <div className="size-full overflow-hidden mask-[linear-gradient(90deg,transparent_0,#000_7%,#000_93%,transparent_100%)]">
                <SlidingStrip className="flex h-full w-max" seconds={48}>
                    {[false, true].map((isCopy) => (
                        <div aria-hidden={isCopy || undefined} className="flex h-full flex-none items-center whitespace-nowrap" key={String(isCopy)}>
                            {QR_STRIP_OCCASIONS.map((occasion, index) => {
                                const href = links.find((link) => link.key === occasion)?.href;
                                const name = t(`occasions.${occasion}`);
                                return (
                                    <Fragment key={occasion}>
                                        {href && !isCopy ? (
                                            <a className={cn(WORDS, 'hover:text-[#f26c6e]', SITE_FOCUS)} href={href}>
                                                {name}
                                            </a>
                                        ) : (
                                            <span className={WORDS}>{name}</span>
                                        )}
                                        <StripStar />
                                        <span className="[font-family:Georgia,'Noto_Serif','Times_New_Roman',serif] text-[16px] leading-none text-[#e8615f] italic">
                                            {features[index]}
                                        </span>
                                        <StripStar />
                                    </Fragment>
                                );
                            })}
                        </div>
                    ))}
                </SlidingStrip>
            </div>
        </div>
    );
}
