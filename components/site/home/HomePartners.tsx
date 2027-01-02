import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { HomeArrow } from '@/components/site/home/HomeArrow';
import { HOME_RICH, HOME_RICH_WIDE } from '@/components/site/home/homeRich';
import { SceneArt } from '@/components/site/home/SceneArt';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SITE_FOCUS, SITE_GRADIENT_TEXT, SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { getForBusinessPath, type VendorPageType } from '@/i18n/publicLocale';
import { showsForBusinessHub } from '@/lib/forBusinessRelease';
import { landingClickAttributes, landingSectionAttributes } from '@/lib/landingTracking';
import type { HomeArtName } from '@/lib/site/home/art';
import { homeProfessions } from '@/lib/site/home/sections';
import { SITE_SECTION } from '@/lib/site/links';
import { cn } from '@/lib/utils';

const STEPS: readonly { key: 'code' | 'guests' | 'join'; icon: ReactNode }[] = [
    { key: 'join', icon: <path d="M10 4H7a7 7 0 0 0 0 14h3M18 4h3a7 7 0 0 1 0 14h-3M9 11h10" /> },
    {
        key: 'guests',
        icon: (
            <>
                <path d="M4 11s3.6-6.5 10-6.5S24 11 24 11s-3.6 6.5-10 6.5S4 11 4 11z" />
                <circle cx="14" cy="11" r="3" />
            </>
        ),
    },
    { key: 'code', icon: <path d="M3 3h22v5a3 3 0 0 0 0 6v5H3v-5a3 3 0 0 0 0-6zM10 15l8-8M10.5 8h.01M17.5 14h.01" /> },
];

const PICTURES: Record<VendorPageType, HomeArtName> = {
    PLANNER: 'partner-planner',
    VENUE: 'partner-venue',
    PHOTOGRAPHER: 'partner-photographer',
    VIDEOGRAPHER: 'partner-videographer',
    DECORATION: 'partner-decoration',
    CATERING: 'partner-catering',
    MUSIC: 'partner-music',
};

export function HomePartners() {
    const t = useTranslations('SiteHome.partners');
    const locale = useLocale() as Locale;

    return (
        <section
            {...landingSectionAttributes('for_business')}
            className={cn(SITE_WRAP, 'pt-10 pb-2.5 max-[900px]:w-full max-[900px]:px-5 min-[901px]:pt-11.5 min-[901px]:pb-7.5')}
            id={SITE_SECTION.partners}
        >
            {/* Heading */}
            <p className="text-[14px] font-bold tracking-[.02em] uppercase min-[901px]:ml-16 min-[901px]:text-[12px]">{t('eyebrow')}</p>
            <h2
                className={cn(
                    SITE_SERIF,
                    SITE_GRADIENT_TEXT,
                    'mt-3 mb-2.5 text-[30px] leading-[1.15] font-bold min-[901px]:mt-4 min-[901px]:mb-4.5 min-[901px]:ml-15.5 min-[901px]:text-[clamp(28px,3.2vw,36px)]',
                )}
            >
                {t.rich('heading', HOME_RICH)}
            </h2>
            <p className="mb-4.5 text-[15.5px] leading-normal min-[901px]:mb-6.5 min-[901px]:ml-15.5 min-[901px]:text-[14.5px] min-[901px]:leading-[1.55]">
                {t('intro')}
            </p>
            {/* How it works */}
            <div className="mb-5.5 min-[901px]:grid min-[901px]:grid-cols-[200px_70px_repeat(3,minmax(0,1fr))] min-[901px]:items-center">
                <p className="mb-1 text-[12px] uppercase min-[901px]:mb-0 min-[901px]:ml-9.5 min-[901px]:text-[19px]">{t('how')}</p>
                <HomeArrow colour="#ffd29a" />
                {STEPS.map(({ key, icon }) => (
                    <div
                        className="border-[#f5dcc4] py-4 not-last:border-b min-[901px]:min-h-24.5 min-[901px]:border-l min-[901px]:border-[#f3dfcf] min-[901px]:px-4.5 min-[901px]:py-0 min-[901px]:not-last:border-b-0"
                        key={key}
                    >
                        <svg
                            aria-hidden="true"
                            className="h-5 w-6 min-[901px]:h-5.5 min-[901px]:w-6.5"
                            fill="none"
                            stroke="#f08a7c"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.5"
                            viewBox="0 0 28 22"
                        >
                            {icon}
                        </svg>
                        <h3 className={cn(SITE_SERIF, 'mt-3.25 mb-0.5 text-[21px] leading-[1.2] font-bold min-[901px]:mt-3 min-[901px]:text-[19px]')}>
                            {t(`steps.${key}.title`)}
                        </h3>
                        <p className="text-[14.5px] leading-[1.45] min-[901px]:text-[12.5px] min-[901px]:leading-[1.35]">
                            {t.rich(`steps.${key}.text`, HOME_RICH_WIDE)}
                        </p>
                    </div>
                ))}
            </div>
            {/* Professions: a row on a phone, with room for its scrollbar */}
            <ul className="-mx-5 -mt-1 mb-5 flex gap-3 overflow-x-auto px-5 pt-1 pb-4 min-[901px]:mx-0 min-[901px]:mt-2.5 min-[901px]:mb-7.5 min-[901px]:grid min-[901px]:grid-cols-7 min-[901px]:overflow-visible min-[901px]:p-0">
                {homeProfessions(locale).map(({ type, href }) => (
                    <li className="flex flex-[0_0_35%]" key={type}>
                        <a
                            className={cn(
                                SITE_FOCUS,
                                'flex w-full flex-col items-center gap-2.5 rounded-[16px] bg-[#fbf3ee] px-1.5 pt-4 pb-3.5 text-center text-[14.5px] leading-[1.2] font-semibold transition-transform duration-200 hover:-translate-y-0.75 motion-reduce:transition-none min-[901px]:pt-3.5 min-[901px]:pb-3 min-[901px]:text-[13.5px]',
                            )}
                            href={href}
                            {...landingClickAttributes({ event: 'business', target: type })}
                        >
                            <SceneArt art={PICTURES[type]} className="size-15 min-[901px]:size-13" />
                            {t(`professions.${type}`)}
                        </a>
                    </li>
                ))}
            </ul>
            {/* Join: its page isn't live everywhere yet */}
            {showsForBusinessHub() && (
                <div className="flex flex-col min-[901px]:mt-7 min-[901px]:items-center">
                    <SiteButton
                        arrow
                        spark
                        href={getForBusinessPath(locale)}
                        size="home"
                        variant="primary"
                        {...landingClickAttributes({ event: 'business', target: 'all' })}
                    >
                        {t('become')}
                    </SiteButton>
                </div>
            )}
        </section>
    );
}
