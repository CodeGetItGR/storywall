import { HomeSections } from '@/components/site/home/HomeSections';
import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import { SitePlansSection } from '@/components/site/shared/SitePlansSection';
import type { Locale } from '@/i18n/config';
import { fetchShowcaseThemes } from '@/lib/invitation/serverThemeCatalogue';
import { landingReviewsFor } from '@/lib/reviews';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { sitePackages } from '@/lib/site/packages';
import { sitePrices } from '@/lib/site/prices';
import { tryDesigns } from '@/lib/site/tryDesign';

export async function HomeContent({ locale }: { locale: Locale }) {
    // Without the designs or the config the page is the same, less the sections that show them.
    const [config, themes] = await Promise.all([loadSiteConfig(), fetchShowcaseThemes().catch(() => [])]);

    return (
        <SitePageFrame locale={locale} page="home">
            <HomeSections
                packages={sitePackages(config, locale)}
                plans={<SitePlansSection locale={locale} size="home" />}
                prices={sitePrices(config, locale)}
                reviews={landingReviewsFor(config?.landingReviews, locale)}
                themes={themes}
                tryDesigns={tryDesigns(config, locale)}
            />
        </SitePageFrame>
    );
}
