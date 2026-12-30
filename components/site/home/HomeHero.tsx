import { useLocale, useTranslations } from 'next-intl';

import { HeroScene } from '@/components/site/home/HeroScene';
import { HeroWord } from '@/components/site/home/HeroWord';
import { HOME_RICH } from '@/components/site/home/homeRich';
import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { siteScreen } from '@/lib/site/screens';
import { cn } from '@/lib/utils';

export function HomeHero() {
    const t = useTranslations('SiteHome');
    const locale = useLocale() as Locale;

    return (
        <section className="relative flex flex-col items-stretch overflow-hidden bg-[linear-gradient(180deg,#ffdca4_0%,#ffe3bb_100%)] px-5 pt-6.5 pb-7.5 min-[901px]:mx-auto min-[901px]:mt-1 min-[901px]:min-h-155 min-[901px]:w-[min(1045px,100%-32px)] min-[901px]:flex-row min-[901px]:items-center min-[901px]:rounded-[40px] min-[901px]:bg-[#fde3b5] min-[901px]:bg-none min-[901px]:p-0">
            {/* Words */}
            <div className="contents min-[901px]:pointer-events-none min-[901px]:relative min-[901px]:z-1 min-[901px]:block min-[901px]:w-[58%] min-[901px]:pt-7.5 min-[901px]:pb-8.5 min-[901px]:pl-14 min-[1061px]:pl-28">
                <p className="mb-1.5 text-[14px] font-semibold min-[901px]:[font-family:Georgia,'Noto_Serif','Times_New_Roman',serif] min-[901px]:font-normal">
                    {t.rich('hero.for', { word: () => <HeroWord words={t.raw('hero.words') as string[]} /> })}
                </p>
                <h1
                    className={cn(
                        SITE_SERIF,
                        'text-[40px] leading-[1.06] font-normal tracking-[-.01em] min-[901px]:mb-7.5 min-[901px]:text-[clamp(36px,4.2vw,50px)]',
                    )}
                >
                    {t.rich('h1', {
                        br: HOME_RICH.d,
                        n: HOME_RICH.n,
                        g: (chunks) => <SiteGradient className="block pb-0.5 min-[901px]:inline-block min-[901px]:pb-1">{chunks}</SiteGradient>,
                    })}
                </h1>
                <p className="mt-4 text-[15.5px] leading-normal min-[901px]:mt-0 min-[901px]:mb-11 min-[901px]:max-w-92.5 min-[901px]:text-[14.5px] min-[901px]:leading-[1.55]">
                    {t('hero.lead')}
                </p>
                <div className="mt-5.5 flex flex-col gap-2.5 min-[901px]:pointer-events-auto min-[901px]:mt-0 min-[901px]:w-fit min-[901px]:flex-row min-[901px]:flex-wrap min-[901px]:items-center">
                    <SiteButton
                        arrow
                        spark
                        href={routes.events.new()}
                        size="home"
                        variant="primary"
                        {...landingClickAttributes({ event: 'create', placement: 'hero' })}
                    >
                        {t('tryFree')}
                    </SiteButton>
                    <SiteButton
                        arrow
                        href={routes.demo}
                        size="home"
                        variant="secondary"
                        {...landingClickAttributes({ event: 'demo', placement: 'hero' })}
                    >
                        <ColouredSpark />
                        {t('hero.example')}
                    </SiteButton>
                </div>
                <p className="mt-2 text-[13.5px] leading-[1.35] font-bold min-[901px]:mt-9 min-[901px]:mb-5.5 min-[901px]:text-[13px]">
                    {t.rich('hero.free', HOME_RICH)}
                </p>
                <p className="mt-1.5 text-center text-[20px] min-[901px]:mt-0 min-[901px]:text-left min-[901px]:text-[21px]">
                    {t('hero.experience')}
                </p>
            </div>
            {/* Phone */}
            <HeroScene
                alt={t('hero.phone')}
                bar={siteScreen('feed-bar', locale)}
                feed={siteScreen('feed-strip', locale)}
                menu={{ newPost: t('hero.newPost'), post: t('hero.menu.post'), story: t('hero.menu.story'), song: t('hero.menu.song') }}
            />
        </section>
    );
}

function ColouredSpark() {
    return (
        <svg aria-hidden="true" className="size-3.75 shrink-0" viewBox="0 0 24 24">
            <defs>
                <linearGradient id="hero-spark" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#f26c6e" />
                    <stop offset="1" stopColor="#ffc644" />
                </linearGradient>
            </defs>
            <path d="M10 2l1.8 5.6L17.5 9l-5.7 1.6L10 16l-1.8-5.4L2.5 9l5.7-1.4z" fill="url(#hero-spark)" />
            <path d="M19 13l.9 2.4 2.3.8-2.3.8L19 19.5l-.9-2.5-2.3-.8 2.3-.8z" fill="#9ccfe8" />
        </svg>
    );
}
