import { getTranslations } from 'next-intl/server';

import type { Locale } from '@/i18n/config';
import { getProductPagePath, getPublicLandingPath } from '@/i18n/publicLocale';
import { absoluteUrl, jsonLdHtml } from '@/lib/seo';
import type { SitePageKey } from '@/lib/site/links';
import { getSiteCopy } from '@/lib/site/metadata';
import type { SitePrice } from '@/lib/site/prices';
import { homeNodes, productPageGraph } from '@/lib/structuredData';

type SiteStructuredDataProps = {
    locale: Locale;
    page: SitePageKey;
    // What a product page sells, at the price it shows.
    price: SitePrice | null;
};

// What the page is, for search. Its questions are SiteFaq's.
export async function SiteStructuredData({ locale, page, price }: SiteStructuredDataProps) {
    const homeUrl = absoluteUrl(getPublicLandingPath(locale));
    const copy = await getSiteCopy(page, locale);
    const shared = await getTranslations({ locale, namespace: 'SiteShared.products' });
    const common = await getTranslations({ locale, namespace: 'OccasionPages.common' });
    const landing = await getTranslations({ locale, namespace: 'LandingPage.meta' });

    const graph =
        page === 'home'
            ? {
                  '@context': 'https://schema.org',
                  '@graph': homeNodes({ locale, url: homeUrl, name: landing('siteName'), description: copy.description }),
              }
            : productPageGraph({
                  locale,
                  url: absoluteUrl(getProductPagePath(page, locale)),
                  name: shared(page),
                  ...copy,
                  home: { name: common('breadcrumbHome'), url: homeUrl },
                  price,
              });

    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(graph) }} />;
}
