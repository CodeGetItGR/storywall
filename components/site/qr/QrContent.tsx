import { getTranslations } from 'next-intl/server';

import { QrCards } from '@/components/site/qr/QrCards';
import { QrClosing } from '@/components/site/qr/QrClosing';
import { QrCollection } from '@/components/site/qr/QrCollection';
import { QrCompare } from '@/components/site/qr/QrCompare';
import { QrDay } from '@/components/site/qr/QrDay';
import { QrEvents } from '@/components/site/qr/QrEvents';
import { QrHero } from '@/components/site/qr/QrHero';
import { QrTry } from '@/components/site/qr/QrTry';
import { SiteFaq } from '@/components/site/shared/SiteFaq';
import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import { SitePlansSection } from '@/components/site/shared/SitePlansSection';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import type { Locale } from '@/i18n/config';
import { liveOccasionsInConfig } from '@/lib/occasions/occasions';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { packagesButtonHref, sitePackages } from '@/lib/site/packages';
import { sitePrices } from '@/lib/site/prices';
import type { FaqEntry } from '@/lib/structuredData';

export async function QrContent({ locale }: { locale: Locale }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr' });
    const config = await loadSiteConfig();
    const price = sitePrices(config, locale).products.QR ?? null;
    const live = liveOccasionsInConfig(config).map(({ eventType }) => eventType);

    return (
        <SitePageFrame locale={locale} page="qr" price={price}>
            {/* Hero */}
            <QrHero live={live} locale={locale} />
            {/* For every event */}
            <QrEvents live={live} locale={locale} />
            {/* The two ways to collect photos */}
            <QrCollection locale={locale} />
            {/* Scan it now */}
            <QrTry locale={locale} />
            {/* Table cards */}
            <QrCards locale={locale} />
            {/* The day */}
            <QrDay locale={locale} />
            {/* Comparison */}
            <QrCompare locale={locale} />
            {/* Plans */}
            <SitePlansSection locale={locale} size="product" />
            {/* Questions */}
            <SiteFaq
                heading={t.rich('faq.heading', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
                items={t.raw('faq.items') as FaqEntry[]}
                size="product"
            />
            {/* Closing */}
            <QrClosing locale={locale} packagesHref={packagesButtonHref('qr', locale, sitePackages(config, locale))} />
        </SitePageFrame>
    );
}
