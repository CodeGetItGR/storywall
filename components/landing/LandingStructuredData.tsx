import { getLocale, getTranslations } from 'next-intl/server';

import type { Locale } from '@/i18n/config';
import { getPublicLandingPath } from '@/i18n/publicLocale';
import { absoluteUrl, jsonLdHtml } from '@/lib/seo';
import { faqPageNode, homeNodes } from '@/lib/structuredData';

// Only facts that stay true without maintenance: name, URL, logo, social profiles, description, category and the FAQ. Pricing is indicative and comes from config, so no offers.
export async function LandingStructuredData() {
    const locale = (await getLocale()) as Locale;
    const t = await getTranslations({ locale, namespace: 'LandingPage.meta' });
    const faq = await getTranslations({ locale, namespace: 'LandingPage.faq' });
    const faqItems = (faq.raw('items') as [string, string][]).map(([q, a]) => ({ q, a }));

    const graph = {
        '@context': 'https://schema.org',
        '@graph': [
            ...homeNodes({ locale, url: absoluteUrl(getPublicLandingPath(locale)), name: t('siteName'), description: t('description') }),
            faqPageNode(faqItems),
        ],
    };

    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(graph) }} />;
}
