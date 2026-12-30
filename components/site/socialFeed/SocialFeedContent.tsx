import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import { SitePlansSection } from '@/components/site/shared/SitePlansSection';
import { SocialFeedSections } from '@/components/site/socialFeed/SocialFeedSections';
import type { Locale } from '@/i18n/config';
import { fetchShowcaseThemes } from '@/lib/invitation/serverThemeCatalogue';
import { liveOccasionsInConfig } from '@/lib/occasions/occasions';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { sitePackages } from '@/lib/site/packages';
import { sitePrices } from '@/lib/site/prices';
import { showcaseOccasions } from '@/lib/site/showcase';
import { socialFeedLinks } from '@/lib/site/socialFeed/links';

export async function SocialFeedContent({ locale }: { locale: Locale }) {
    const [config, themes] = await Promise.all([loadSiteConfig(), fetchShowcaseThemes()]);
    const price = sitePrices(config, locale).products.FEED ?? null;
    const links = socialFeedLinks(locale, {
        hasDesigns: showcaseOccasions(themes).length > 0,
        live: liveOccasionsInConfig(config).map(({ eventType }) => eventType),
        packages: sitePackages(config, locale),
    });

    return (
        <SitePageFrame locale={locale} page="socialFeed" price={price}>
            <SocialFeedSections links={links} plans={<SitePlansSection locale={locale} size="product" />} />
        </SitePageFrame>
    );
}
