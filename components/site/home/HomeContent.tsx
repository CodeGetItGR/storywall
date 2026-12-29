import { getTranslations } from 'next-intl/server';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteFaq } from '@/components/site/shared/SiteFaq';
import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import { SitePlansSection } from '@/components/site/shared/SitePlansSection';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import type { FaqEntry } from '@/lib/structuredData';
import { cn } from '@/lib/utils';

export async function HomeContent({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteHome' });

    return (
        <SitePageFrame locale={locale} page="home">
            {/* Hero */}
            <section className={cn(SITE_WRAP, 'py-10')}>
                <h1 className={cn(SITE_SERIF, 'text-[40px] leading-[1.06] font-normal tracking-[-.01em] min-[901px]:text-[clamp(36px,4.2vw,50px)]')}>
                    {t.rich('h1', {
                        br: () => <br className="max-[900px]:hidden" />,
                        g: (chunks) => <SiteGradient className="block pb-0.5 min-[901px]:inline-block min-[901px]:pb-1">{chunks}</SiteGradient>,
                    })}
                </h1>
            </section>
            {/* Plans. Ads, notices and older pages still link to #pricing. */}
            <div id="pricing">
                <SitePlansSection locale={locale} size="home" />
            </div>
            {/* Questions */}
            <SiteFaq
                action={
                    <SiteButton
                        arrow
                        className="border border-black/12 min-[901px]:border-0"
                        href={routes.demo}
                        size="home"
                        variant="secondary"
                        {...landingClickAttributes({ event: 'demo', placement: 'faq' })}
                    >
                        {t('faq.demo')}
                    </SiteButton>
                }
                heading={t.rich('faq.heading', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
                intro={t('faq.intro')}
                items={t.raw('faq.items') as FaqEntry[]}
                size="home"
            />
        </SitePageFrame>
    );
}
