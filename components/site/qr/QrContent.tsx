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

export async function QrContent({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr' });
    const price = sitePrices(await loadSiteConfig(), locale).products.QR ?? null;

    return (
        <SitePageFrame locale={locale} page="qr" price={price}>
            {/* Hero */}
            <section className={cn(SITE_WRAP, 'py-10')}>
                <h1
                    className={cn(
                        SITE_SERIF,
                        'text-[clamp(21px,6.3vw,27px)] leading-[1.1] font-normal tracking-[-.005em] whitespace-nowrap min-[901px]:text-[27px]',
                    )}
                >
                    {t.rich('h1', { b: (chunks) => <b className="text-[clamp(23px,6.8vw,29px)] min-[901px]:text-[29px]">{chunks}</b> })}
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
