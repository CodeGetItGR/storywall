import { getTranslations } from 'next-intl/server';

import { SiteFaq } from '@/components/site/shared/SiteFaq';
import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { siteFaqItems } from '@/lib/site/faq';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { sitePrices } from '@/lib/site/prices';
import type { FaqEntry } from '@/lib/structuredData';
import { cn } from '@/lib/utils';

// Its board has a price box instead of the plans, so the header's packages link opens the home page's.
export async function InvitationContent({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteInvitation' });
    const price = sitePrices(await loadSiteConfig(), locale).products.INVITATION ?? null;
    const priceText = price && (price.from ? t('faq.priceFrom', { amount: price.label }) : price.label);

    return (
        <SitePageFrame locale={locale} page="invitation" price={price}>
            {/* Hero */}
            <section className={cn(SITE_WRAP, 'py-10')}>
                <h1 className={cn(SITE_SERIF, 'text-[38px] leading-[1.08] font-normal tracking-[-.005em] min-[901px]:text-[clamp(40px,4.2vw,54px)]')}>
                    {t.rich('h1', {
                        br: () => <br />,
                        g: (chunks) => <SiteGradient className="inline-block pb-1.5">{chunks}</SiteGradient>,
                    })}
                </h1>
            </section>
            {/* Questions */}
            <SiteFaq
                heading={t.rich('faq.heading', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
                items={siteFaqItems(t.raw('faq.items') as FaqEntry[], priceText)}
                size="product"
            />
        </SitePageFrame>
    );
}
