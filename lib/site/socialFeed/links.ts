import type { Locale } from '@/i18n/config';
import { getPublicLandingPath } from '@/i18n/publicLocale';
import type { EventTypeConvention } from '@/lib/api/types';
import { routes } from '@/lib/routes';
import { SITE_SECTION, siteOccasionLinks, siteProductLinks } from '@/lib/site/links';

// Where the page's own links go. Null: that page isn't open, so there is no link.
export type SocialFeedLinks = {
    demo: string;
    // Null: there is no design to show, so the home page has no such section.
    designs: string | null;
    occasions: Record<string, string | null>;
    qr: string | null;
    rsvp: string | null;
};

// `live`: the event types whose page is open right now. `hasDesigns`: whether the home page shows any.
export function socialFeedLinks(locale: Locale, live: readonly EventTypeConvention[], hasDesigns: boolean): SocialFeedLinks {
    const products = Object.fromEntries(siteProductLinks(locale).map(({ key, href }) => [key, href]));

    return {
        demo: routes.demo,
        designs: hasDesigns ? `${getPublicLandingPath(locale)}#${SITE_SECTION.showcase}` : null,
        occasions: Object.fromEntries(siteOccasionLinks(locale, live).map(({ key, href }) => [key, href])),
        qr: products.qr,
        rsvp: products.invitation && `${products.invitation}#rsvp`,
    };
}
