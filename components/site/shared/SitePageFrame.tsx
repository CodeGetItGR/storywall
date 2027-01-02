import type { ReactNode } from 'react';

import { CookieConsent } from '@/components/consent/CookieConsent';
import { SiteFooter } from '@/components/site/shared/SiteFooter';
import { SiteHeader } from '@/components/site/shared/SiteHeader';
import { SiteShell } from '@/components/site/shared/SiteShell';
import { SiteStructuredData } from '@/components/site/shared/SiteStructuredData';
import type { Locale } from '@/i18n/config';
import type { ProductPage } from '@/i18n/publicLocale';
import { liveOccasionsInConfig } from '@/lib/occasions/occasions';
import type { SingleProduct } from '@/lib/site/combinations';
import { openingSale } from '@/lib/site/eventType';
import type { SitePageKey } from '@/lib/site/links';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { packagesHref, sitePackages } from '@/lib/site/packages';
import { sitePrices, siteSales } from '@/lib/site/prices';
import { siteSettings } from '@/lib/site/settings';
import { SiteSelectionProvider } from '@/providers/site/SiteSelectionProvider';

const PAGE_PRODUCT: Record<ProductPage, SingleProduct> = { invitation: 'INVITATION', socialFeed: 'FEED', qr: 'QR' };

type SitePageFrameProps = {
    children: ReactNode;
    // The one in the address (requestedEventType).
    eventType: string | null;
    locale: Locale;
    page: SitePageKey;
};

// Everything around a new public page's own sections: search data, header, footer, cookie consent, and the event type its
// prices are for. The browser gets the prices and the footer's settings, not the whole config.
export async function SitePageFrame({ children, eventType, locale, page }: SitePageFrameProps) {
    const config = await loadSiteConfig();
    const sales = config && siteSales(config);
    const settings = config && siteSettings(config);
    const liveOccasions = liveOccasionsInConfig(config).map((occasion) => occasion.eventType);
    // Search engines always see the prices the plain page opens with, whatever the address asks for.
    const { products } = sitePrices(openingSale(sales ?? []), locale);

    // One answer for the header, the phone's menu and the footer.
    const packages = packagesHref(page, locale, sitePackages(sales));

    return (
        <SiteSelectionProvider requested={eventType} sales={sales}>
            {/* Search data */}
            <SiteStructuredData locale={locale} page={page} price={(page !== 'home' && products[PAGE_PRODUCT[page]]) || null} />
            {/* Header, sections, footer */}
            <SiteShell
                footer={<SiteFooter liveOccasions={liveOccasions} packagesHref={packages} page={page} settings={settings} />}
                header={<SiteHeader packagesHref={packages} page={page} />}
                page={page}
            >
                {children}
            </SiteShell>
            {/* Cookie consent */}
            <CookieConsent />
        </SiteSelectionProvider>
    );
}
