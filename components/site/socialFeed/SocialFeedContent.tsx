import { getTranslations } from 'next-intl/server';

import { SiteFaq } from '@/components/site/shared/SiteFaq';
import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import { SitePlansSection } from '@/components/site/shared/SitePlansSection';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { sitePrices } from '@/lib/site/prices';
import type { FaqEntry } from '@/lib/structuredData';
import { cn } from '@/lib/utils';

export async function SocialFeedContent({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteSocialFeed' });
    const price = sitePrices(await loadSiteConfig(), locale).products.FEED ?? null;

    return (
        <SitePageFrame locale={locale} page="socialFeed" price={price}>
            {/* Hero */}
            <section className={cn(SITE_WRAP, 'py-10')}>
                <h1 className={cn(SITE_SERIF, 'text-[38px] leading-[1.1] font-normal tracking-[-.005em]')}>
                    {t.rich('h1', {
                        brand: (chunks) => <span className="block text-[34px] min-[901px]:text-[39px]">{chunks}</span>,
                        g: (chunks) => (
                            <SiteGradient className="block w-fit pb-1.5 text-[clamp(54px,16.4vw,72px)] leading-[1.12] whitespace-nowrap min-[901px]:text-[60px]">
                                {chunks}
                            </SiteGradient>
                        ),
                        line: (chunks) => <span className="mt-2 block text-[22px] leading-[1.3]">{chunks}</span>,
                    })}
                </h1>
            </section>
            {/* Plans */}
            <SitePlansSection locale={locale} size="product" />
            {/* Questions */}
            <SiteFaq
                heading={t.rich('faq.heading', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
                items={t.raw('faq.items') as FaqEntry[]}
                size="product"
            />
        </SitePageFrame>
    );
}
