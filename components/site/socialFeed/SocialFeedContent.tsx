import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import { SitePlans } from '@/components/site/shared/SitePlans';
import { SocialFeedSections } from '@/components/site/socialFeed/SocialFeedSections';
import type { Locale } from '@/i18n/config';
import { fetchShowcaseThemes } from '@/lib/invitation/serverThemeCatalogue';
import { liveOccasionsInConfig } from '@/lib/occasions/occasions';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { sitePackages } from '@/lib/site/packages';
import { siteSales } from '@/lib/site/prices';
import { showcaseOccasions } from '@/lib/site/showcase';
import { socialFeedLinks } from '@/lib/site/socialFeed/links';

export async function SocialFeedContent({ eventType, locale }: { eventType: string | null; locale: Locale }) {
    const [config, themes] = await Promise.all([loadSiteConfig(), fetchShowcaseThemes()]);
    const links = socialFeedLinks(locale, {
        hasDesigns: showcaseOccasions(themes).length > 0,
        live: liveOccasionsInConfig(config).map((occasion) => occasion.eventType),
        packages: sitePackages(config && siteSales(config)),
    });

    return (
        <SitePageFrame eventType={eventType} locale={locale} page="socialFeed">
            <SocialFeedSections links={links} plans={<SitePlans size="product" />} />
        </SitePageFrame>
    );
}
