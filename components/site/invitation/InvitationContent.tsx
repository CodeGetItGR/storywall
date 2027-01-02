import { getTranslations } from 'next-intl/server';

import { InvitationView } from '@/components/site/invitation/InvitationView';
import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import type { Locale } from '@/i18n/config';
import { fetchShowcaseThemes } from '@/lib/invitation/serverThemeCatalogue';
import { liveOccasionsInConfig } from '@/lib/occasions/occasions';
import { openingSale } from '@/lib/site/eventType';
import { marqueeItems } from '@/lib/site/invitationPage';
import { siteProductLinks } from '@/lib/site/links';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { sitePrices, siteSales } from '@/lib/site/prices';
import { tryDesigns } from '@/lib/site/tryDesign';

// Its board has a price box instead of the plans, so the header's packages link opens the home page's.
export async function InvitationContent({ eventType, locale }: { eventType: string | null; locale: Locale }) {
    const [t, config, themes] = await Promise.all([
        getTranslations({ locale, namespace: 'SiteInvitation' }),
        loadSiteConfig(),
        fetchShowcaseThemes(),
    ]);
    const { products } = sitePrices(openingSale(siteSales(config)), locale);
    const live = liveOccasionsInConfig(config).map((occasion) => occasion.eventType);
    const hrefs = Object.fromEntries(siteProductLinks(locale).map(({ href, key }) => [key, href]));

    return (
        <SitePageFrame eventType={eventType} locale={locale} page="invitation">
            <InvitationView
                hrefs={hrefs}
                locale={locale}
                marquee={marqueeItems(locale, live)}
                openingPrice={products.INVITATION ?? null}
                t={t}
                themes={themes}
                tryDesigns={tryDesigns(config, locale)}
            />
        </SitePageFrame>
    );
}
