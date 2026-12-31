import { HomeSections } from '@/components/site/home/HomeSections';
import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import type { Locale } from '@/i18n/config';
import { fetchShowcaseThemes } from '@/lib/invitation/serverThemeCatalogue';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { siteReviews } from '@/lib/site/reviews';
import { tryDesigns } from '@/lib/site/tryDesign';

// eventType: the one in the address, on every page (requestedEventType).
export async function HomeContent({ eventType, locale }: { eventType: string | null; locale: Locale }) {
    // Without the designs or the config the page is the same, less the sections that show them.
    const [config, themes] = await Promise.all([loadSiteConfig(), fetchShowcaseThemes().catch(() => [])]);

    return (
        <SitePageFrame eventType={eventType} locale={locale} page="home">
            <HomeSections reviews={siteReviews(config, locale)} themes={themes} tryDesigns={tryDesigns(config, locale)} />
        </SitePageFrame>
    );
}
