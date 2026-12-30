import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { CookieConsent } from '@/components/consent/CookieConsent';
import { SiteFooter } from '@/components/site/shared/SiteFooter';
import { SiteHeader } from '@/components/site/shared/SiteHeader';
import { SiteShell } from '@/components/site/shared/SiteShell';
import { SiteStructuredData } from '@/components/site/shared/SiteStructuredData';
import { appConfigKeys } from '@/hooks/useAppConfig';
import type { Locale } from '@/i18n/config';
import { liveOccasionsInConfig } from '@/lib/occasions/occasions';
import { makeQueryClient } from '@/lib/queryClient';
import type { SitePageKey } from '@/lib/site/links';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { packagesHref, sitePackages } from '@/lib/site/packages';
import type { SitePrice } from '@/lib/site/prices';

type SitePageFrameProps = {
    children: ReactNode;
    locale: Locale;
    page: SitePageKey;
    price?: SitePrice | null;
};

// Everything around a new public page's own sections: search data, header, footer, cookie consent, and the config for
// the parts that read it in the browser.
export async function SitePageFrame({ children, locale, page, price = null }: SitePageFrameProps) {
    const config = await loadSiteConfig();
    const queryClient = makeQueryClient();
    if (config) queryClient.setQueryData(appConfigKeys.all, config);
    const liveOccasions = liveOccasionsInConfig(config).map(({ eventType }) => eventType);

    // One answer for the header, the phone's menu and the footer.
    const packages = packagesHref(page, locale, sitePackages(config, locale));

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            {/* Search data */}
            <SiteStructuredData locale={locale} page={page} price={price} />
            {/* Header, sections, footer */}
            <SiteShell
                footer={<SiteFooter liveOccasions={liveOccasions} packagesHref={packages} page={page} />}
                header={<SiteHeader packagesHref={packages} page={page} />}
                page={page}
            >
                {children}
            </SiteShell>
            {/* Cookie consent */}
            <CookieConsent />
        </HydrationBoundary>
    );
}
