import { useLocale, useTranslations } from 'next-intl';

import { SiteAccountLink } from '@/components/site/shared/SiteAccountLink';
import { SiteAnchor } from '@/components/site/shared/SiteAnchor';
import { SiteCreateButton } from '@/components/site/shared/SiteCreateButton';
import { SiteLanguageLinks } from '@/components/site/shared/SiteLanguageLinks';
import { SiteLogo } from '@/components/site/shared/SiteLogo';
import { SiteMobileMenu } from '@/components/site/shared/SiteMobileMenu';
import { SITE_FOCUS, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import { siteHeaderLinks, type SitePageKey, siteProductLinks } from '@/lib/site/links';
import { cn } from '@/lib/utils';

// Stays on screen, below the notice bar when there is one. A server component: which pages are live is read there.
// packagesHref: where "packages and pricing" goes.
export function SiteHeader({ packagesHref, page }: { packagesHref: string; page: SitePageKey }) {
    const t = useTranslations('SiteShared');
    const locale = useLocale() as Locale;
    const links = siteHeaderLinks(page, locale, packagesHref);
    const linkClass = cn('hover:text-[#f26c6e]', SITE_FOCUS);

    return (
        <header className="sticky top-(--site-notice-h,0px) z-30 bg-white/92 backdrop-blur-[10px]">
            <div className={cn(SITE_WRAP, 'flex h-16 items-center gap-2.5 min-[901px]:h-19.5 min-[901px]:gap-5.5')}>
                {/* Logo */}
                <SiteLogo page={page} placement="header" />

                {/* Navigation */}
                <nav
                    aria-label={t('menuLabel')}
                    className="ml-auto hidden items-center gap-3.5 text-[12.5px] whitespace-nowrap min-[901px]:flex min-[1061px]:gap-5.5 min-[1061px]:text-[13px]"
                >
                    {links.map(({ key, href }) => (
                        <SiteAnchor
                            className={linkClass}
                            href={href ?? undefined}
                            key={key}
                            {...landingClickAttributes({ event: 'nav', placement: 'header', target: key })}
                        >
                            {t(`links.${key}`)}
                        </SiteAnchor>
                    ))}
                    <SiteAccountLink className={cn('font-bold', linkClass)} placement="header" />
                    <SiteCreateButton />
                    <SiteLanguageLinks className="text-[12px]" />
                </nav>

                {/* Phone */}
                <SiteCreateButton className="min-[901px]:hidden" />
                <SiteMobileMenu links={links} products={siteProductLinks(locale)} />
            </div>
        </header>
    );
}
