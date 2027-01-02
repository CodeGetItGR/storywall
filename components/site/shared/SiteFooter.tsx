import { useLocale, useTranslations } from 'next-intl';

import { CookieSettingsLink } from '@/components/consent/CookieSettingsLink';
import { LandingMotionToggle } from '@/components/landing/LandingMotionToggle';
import { SiteFooterColumn } from '@/components/site/shared/SiteFooterColumn';
import { SiteFooterCompany } from '@/components/site/shared/SiteFooterCompany';
import { SiteFooterContact } from '@/components/site/shared/SiteFooterContact';
import { SiteLogo } from '@/components/site/shared/SiteLogo';
import { SiteNewsletter } from '@/components/site/shared/SiteNewsletter';
import { SITE_FOCUS } from '@/components/site/shared/siteStyles';
import { AppLink } from '@/components/ui/AppLink';
import type { Locale } from '@/i18n/config';
import { localizeLegalHref } from '@/i18n/publicLocale';
import type { EventTypeConvention } from '@/lib/api/types';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { SOCIAL_PROFILES } from '@/lib/seo';
import { siteCompanyLinks, siteOccasionLinks, type SitePageKey, siteProductLinks } from '@/lib/site/links';
import type { SiteSettings } from '@/lib/site/settings';
import { cn } from '@/lib/utils';

const LEGAL_LINKS = [
    { key: 'terms', href: routes.legal.terms() },
    { key: 'privacy', href: routes.legal.privacy() },
    { key: 'cookies', href: routes.legal.cookies() },
    { key: 'withdrawal', href: routes.legal.withdrawalTerms() },
    { key: 'contact', href: routes.contact },
    { key: 'communityGuidelines', href: routes.legal.communityGuidelines() },
    { key: 'reportContent', href: routes.reportContent },
] as const;

const HEADING = 'mt-1.5 mb-3 text-[12px] leading-none font-bold uppercase';
const SMALL_LINK = cn('py-1 hover:text-[#f26c6e] min-[901px]:py-0', SITE_FOCUS);

type SiteFooterProps = {
    // The event types whose page renders right now (loadLiveOccasions).
    liveOccasions: readonly EventTypeConvention[];
    // Where "packages and pricing" goes.
    packagesHref: string;
    page: SitePageKey;
    // Null: the server couldn't read them (useSiteSettings).
    settings: SiteSettings | null;
};

// A server component: which pages are live is read there.
export function SiteFooter({ liveOccasions, packagesHref, page, settings }: SiteFooterProps) {
    const t = useTranslations('SiteShared');
    const locale = useLocale() as Locale;
    const columns = [
        { heading: t('links.products'), links: siteProductLinks(locale).map((link) => ({ ...link, label: t(`products.${link.key}`) })) },
        {
            heading: t('links.occasions'),
            links: siteOccasionLinks(locale, liveOccasions).map((link) => ({ ...link, label: t(`occasions.${link.key}`) })),
        },
        {
            heading: 'StoryWall',
            links: [
                ...siteCompanyLinks(locale, packagesHref).map((link) => ({ ...link, label: t(`links.${link.key}`) })),
                { key: 'login', href: routes.login, label: t('login') },
            ],
        },
    ];

    return (
        <footer
            {...landingSectionAttributes('footer')}
            className="bg-[#fbf6f2] px-5 pt-8.5 pb-6.5 text-[14px] min-[901px]:px-4 min-[901px]:pt-10 min-[901px]:pb-7.5"
        >
            <div className="mx-auto max-w-(--site-w)">
                <div className="grid grid-cols-2 gap-6 min-[901px]:grid-cols-[1.3fr_repeat(3,minmax(0,1fr))]">
                    {/* Brand, contact, newsletter, social */}
                    <div className="col-span-2 min-w-0 min-[901px]:col-span-1">
                        <SiteLogo page={page} placement="footer" />
                        <p className="mt-3 max-w-65 text-[#555]">{t('footer.tagline')}</p>
                        <SiteFooterContact settings={settings} />
                        <SiteNewsletter heading={t('footer.newsletter')} headingClassName={HEADING} settings={settings} />
                        <ul className="mt-5 flex flex-wrap gap-x-4.5 gap-y-1.5">
                            {SOCIAL_PROFILES.map(({ key, href }) => (
                                <li key={key}>
                                    <a className={SMALL_LINK} href={href} rel="noopener noreferrer" target="_blank">
                                        {t(`footer.socialLinks.${key}`)}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                    {/* Products, occasions, StoryWall */}
                    {columns.map(({ heading, links }) => (
                        <SiteFooterColumn heading={heading} headingClassName={HEADING} key={heading} links={links} />
                    ))}
                </div>

                {/* Company, legal, movement */}
                <div className="mt-7 flex flex-col gap-2.5 border-t border-[#eee2d8] pt-4 text-[12.5px] text-[#888]">
                    <SiteFooterCompany settings={settings} />
                    <div className="flex flex-wrap items-center gap-x-4.5 gap-y-1.5">
                        {LEGAL_LINKS.map(({ key, href }) => (
                            <AppLink className={SMALL_LINK} href={localizeLegalHref(href, locale)} key={key}>
                                {t(`footer.legalLinks.${key}`)}
                            </AppLink>
                        ))}
                        <CookieSettingsLink className={SMALL_LINK} />
                    </div>
                    <LandingMotionToggle className="self-start" />
                </div>
            </div>
        </footer>
    );
}
