import { getLocale, getTranslations } from 'next-intl/server';

import { ProtectedImage } from '@/components/common/ProtectedImage';
import { CookieSettingsLink } from '@/components/consent/CookieSettingsLink';
import { LandingMotionToggle } from '@/components/landing/LandingMotionToggle';
import { LandingNewsletter } from '@/components/landing/LandingNewsletter';
import { AppLink } from '@/components/ui/AppLink';
import type { Locale } from '@/i18n/config';
import { getForBusinessPath, getQrWeddingPath, localizeLegalHref } from '@/i18n/publicLocale';
import { showsForBusinessHub } from '@/lib/forBusinessRelease';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { qrLinkAttributes } from '@/lib/linkClicks';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { loadLiveOccasions } from '@/lib/occasions/liveOccasions.server';
import { occasionPath } from '@/lib/occasions/occasions';
import { loadQrWeddingPageLive } from '@/lib/qrWeddingPage.server';
import { routes } from '@/lib/routes';
import { SOCIAL_PROFILES } from '@/lib/seo';
import { SITE_SECTION } from '@/lib/site/links';

// Every in-page anchor here must match an id rendered by a landing section.
const EXPLORE_LINKS = [
    { key: 'platform', href: '#platformStories' },
    { key: 'howItWorks', href: '#howItWorks' },
    { key: 'features', href: '#experience' },
    { key: 'plans', href: '#pricing' },
    { key: 'faq', href: '#faq' },
] as const;

// The new home page has other sections. It has none for how it works and features, so those two links go.
const NEW_HOME_LINKS = [
    { key: 'platform', href: `#${SITE_SECTION.products}` },
    { key: 'plans', href: `#${SITE_SECTION.packages}` },
    { key: 'faq', href: `#${SITE_SECTION.faq}` },
] as const;

const TOP_HREF = '#top-preview';

const LEGAL_LINKS = [
    { key: 'privacy', href: routes.legal.privacy() },
    { key: 'terms', href: routes.legal.terms() },
    { key: 'cookies', href: routes.legal.cookies() },
    { key: 'withdrawal', href: routes.legal.withdrawalTerms() },
    { key: 'contact', href: routes.contact },
] as const;

const COLUMN_HEADING = 'mb-5.5 text-[9px] font-black tracking-[0.16em] text-white/48';
const COLUMN_ITEM = 'py-1.5 text-[13px] leading-[1.35] text-white';
const COLUMN_LINK = `${COLUMN_ITEM} no-underline transition-[opacity,transform] duration-250 ease-[ease] hover:translate-x-0.75 hover:opacity-[0.62] motion-reduce:transition-none`;

// anchorBase prefixes the Explore anchors, so another page can point them at the homepage sections.
export async function LandingFooter({ anchorBase = '', topHref = TOP_HREF }: { anchorBase?: string; topHref?: string } = {}) {
    const t = await getTranslations('LandingPage.footer');
    const pages = await getTranslations('OccasionPages');
    const locale = (await getLocale()) as Locale;
    const occasions = await loadLiveOccasions();
    const showsQrWedding = await loadQrWeddingPageLive();
    const showsForBusiness = showsForBusinessHub();
    const columns = occasions.length > 0 ? 'min-[761px]:grid-cols-[1.65fr_0.75fr_0.75fr_0.75fr]' : 'min-[761px]:grid-cols-[1.65fr_0.75fr_0.75fr]';

    return (
        <footer
            {...landingSectionAttributes('footer')}
            className="overflow-hidden bg-[#262626] px-5 pt-14.5 pb-6 text-white min-[761px]:px-[5vw] min-[761px]:pt-18.5"
        >
            <div
                className={`grid grid-cols-2 gap-x-6.5 gap-y-10.5 border-b border-white/14 pb-13.5 ${columns} min-[761px]:gap-[5vw] min-[761px]:pb-19`}
            >
                {/* Brand */}
                <div className="col-span-2 min-[761px]:col-span-1">
                    <div className="w-[min(82vw,330px)] leading-none min-[761px]:w-[clamp(179px,19.6vw,301px)]">
                        <ProtectedImage
                            unoptimized
                            alt={t('imageAlt')}
                            src="/landing/storywall-2.webp"
                            width={600}
                            height={119}
                            loading="lazy"
                            className="block h-auto w-full object-contain"
                        />
                    </div>
                    <p className="mt-4 max-w-[320px] text-[13px] leading-[1.55] text-white/68 min-[761px]:mt-5 min-[761px]:text-sm">
                        {t('lineOne')}
                        <br />
                        {t('lineTwo')}
                    </p>
                    <LandingMotionToggle className="mt-3 text-[13px] text-white/68" />
                    {/* Newsletter */}
                    <LandingNewsletter heading={t('newsletter')} headingClassName={COLUMN_HEADING} />
                </div>
                {/* Explore */}
                <div className="flex flex-col items-start">
                    <div className={COLUMN_HEADING}>{t('explore')}</div>
                    {(showsNewLanding() ? NEW_HOME_LINKS : EXPLORE_LINKS).map(({ key, href }) => (
                        <a className={COLUMN_LINK} href={`${anchorBase}${href}`} key={key}>
                            {t(`exploreLinks.${key}`)}
                        </a>
                    ))}
                    {showsQrWedding && (
                        <a className={COLUMN_LINK} href={getQrWeddingPath(locale)} {...qrLinkAttributes('footer')}>
                            {t('exploreLinks.qrWedding')}
                        </a>
                    )}
                    {showsForBusiness && (
                        <a className={COLUMN_LINK} href={getForBusinessPath(locale)}>
                            {t('exploreLinks.forBusiness')}
                        </a>
                    )}
                </div>
                {/* Occasions */}
                {occasions.length > 0 && (
                    <div className="flex flex-col items-start">
                        <div className={COLUMN_HEADING}>{t('occasions')}</div>
                        {occasions.map((occasion) => (
                            <a className={COLUMN_LINK} href={occasionPath(occasion, locale)} key={occasion.eventType}>
                                {pages(`${occasion.eventType}.name`)}
                            </a>
                        ))}
                    </div>
                )}
                {/* Social */}
                <div className="flex flex-col items-start">
                    <div className={COLUMN_HEADING}>{t('social')}</div>
                    {SOCIAL_PROFILES.map(({ key, href }) => (
                        <a className={COLUMN_LINK} href={href} key={key} rel="noopener noreferrer" target="_blank">
                            {t(`socialLinks.${key}`)}
                        </a>
                    ))}
                </div>
            </div>
            {/* Wordmark */}
            <div className="box-border w-full overflow-visible pt-10.5 pb-6.5 [font-family:var(--editorial)] text-[clamp(52px,16.5vw,70px)] leading-[0.82] font-normal tracking-[-0.06em] whitespace-nowrap text-white min-[761px]:w-auto min-[761px]:pt-12.5 min-[761px]:pb-7.5 min-[761px]:text-[clamp(110px,17vw,310px)] min-[761px]:leading-[0.72] min-[761px]:tracking-[-0.075em]">
                STORYWALL
            </div>
            {/* Legal */}
            <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-t border-white/16 pt-5.5 text-[9px] font-extrabold tracking-widest text-white/62 min-[761px]:grid-cols-[1fr_auto_1fr] min-[761px]:gap-6.5">
                <span>{t('copyright')}</span>
                <div className="col-span-2 row-start-2 flex flex-wrap gap-4.5 min-[761px]:col-span-1 min-[761px]:row-start-1">
                    <AppLink
                        className="text-white/62 no-underline hover:text-white"
                        href={localizeLegalHref(routes.legal.communityGuidelines(), locale)}
                    >
                        {t('communityGuidelines')}
                    </AppLink>
                    <AppLink className="text-white/62 no-underline hover:text-white" href={routes.reportContent}>
                        {t('reportContent')}
                    </AppLink>
                    {LEGAL_LINKS.map(({ key, href }) => (
                        <AppLink key={key} className="text-white/62 no-underline hover:text-white" href={localizeLegalHref(href, locale)}>
                            {t(`legalLinks.${key}`)}
                        </AppLink>
                    ))}
                    <CookieSettingsLink className="text-white/62 hover:text-white" />
                </div>
                <a className="justify-self-end text-white no-underline max-[760px]:col-start-2 max-[760px]:row-start-1" href={topHref}>
                    {t('backToTop')} ↑
                </a>
            </div>
        </footer>
    );
}
