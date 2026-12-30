import { getTranslations } from 'next-intl/server';

import { InvitationView } from '@/components/site/invitation/InvitationView';
import { SitePageFrame } from '@/components/site/shared/SitePageFrame';
import type { Locale } from '@/i18n/config';
import { fetchShowcaseThemes } from '@/lib/invitation/serverThemeCatalogue';
import { liveOccasionsInConfig } from '@/lib/occasions/occasions';
import { invitationAddonPrices } from '@/lib/site/invitationAddons';
import { invitationExtras, marqueeItems } from '@/lib/site/invitationPage';
import { siteProductLinks } from '@/lib/site/links';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { sitePrices } from '@/lib/site/prices';
import { tryDesigns } from '@/lib/site/tryDesign';

// Its board has a price box instead of the plans, so the header's packages link opens the home page's.
export async function InvitationContent({ locale }: { locale: Locale }) {
    const [t, config, themes] = await Promise.all([
        getTranslations({ locale, namespace: 'SiteInvitation' }),
        loadSiteConfig(),
        fetchShowcaseThemes(),
    ]);
    const prices = sitePrices(config, locale);
    const live = liveOccasionsInConfig(config).map(({ eventType }) => eventType);
    const hrefs = Object.fromEntries(siteProductLinks(locale).map(({ href, key }) => [key, href]));

    return (
        <SitePageFrame locale={locale} page="invitation" price={prices.products.INVITATION ?? null}>
            <InvitationView
                extras={invitationExtras(prices, invitationAddonPrices(config, locale), hrefs)}
                locale={locale}
                marquee={marqueeItems(locale, live)}
                prices={prices}
                t={t}
                themes={themes}
                tryDesigns={tryDesigns(config, locale)}
            />
        </SitePageFrame>
    );
}
