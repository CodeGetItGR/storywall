import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import { SitePlansSection } from '@/components/site/shared/SitePlansSection';
import { SocialFeedSections } from '@/components/site/socialFeed/SocialFeedSections';
import type { Locale } from '@/i18n/config';
import { liveOccasionsInConfig } from '@/lib/occasions/occasions';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { sitePrices } from '@/lib/site/prices';
import { socialFeedLinks } from '@/lib/site/socialFeed/links';

export async function SocialFeedContent({ locale }: { locale: Locale }) {
    const config = await loadSiteConfig();
    const price = sitePrices(config, locale).products.FEED ?? null;
    const links = socialFeedLinks(
        locale,
        liveOccasionsInConfig(config).map(({ eventType }) => eventType),
    );

    return (
        <SitePageFrame locale={locale} page="socialFeed" price={price}>
            <SocialFeedSections links={links} plans={<SitePlansSection locale={locale} size="product" />} />
        </SitePageFrame>
    );
}
