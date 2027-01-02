import { InvitationClosing } from '@/components/site/invitation/InvitationClosing';
import { InvitationExtras } from '@/components/site/invitation/InvitationExtras';
import { InvitationFaq } from '@/components/site/invitation/InvitationFaq';
import { InvitationFeatures } from '@/components/site/invitation/InvitationFeatures';
import { InvitationHero } from '@/components/site/invitation/InvitationHero';
import { InvitationPrice } from '@/components/site/invitation/InvitationPrice';
import { InvitationRsvp } from '@/components/site/invitation/InvitationRsvp';
import { InvitationSteps } from '@/components/site/invitation/InvitationSteps';
import type { InvitationText } from '@/components/site/invitation/richText';
import { SiteShowcase } from '@/components/site/shared/SiteShowcase';
import type { Locale } from '@/i18n/config';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import type { InvitationExtraHrefs, MarqueeItem } from '@/lib/site/invitationPage';
import type { SitePrice } from '@/lib/site/prices';
import { showcaseOccasions } from '@/lib/site/showcase';
import type { TryDesigns } from '@/lib/site/tryDesign';

type InvitationViewProps = {
    // The extras' own pages.
    hrefs: InvitationExtraHrefs;
    locale: Locale;
    marquee: MarqueeItem[];
    // The invitation's price for the event type the page opens on.
    openingPrice: SitePrice | null;
    t: InvitationText;
    themes: readonly InvitationThemeCardDto[];
    tryDesigns: TryDesigns;
};

// Every section of the invitation page, in the board's order. A price box stands where other pages have the plans.
export function InvitationView({ hrefs, locale, marquee, openingPrice, t, themes, tryDesigns }: InvitationViewProps) {
    return (
        <>
            {/* Hero */}
            <InvitationHero locale={locale} marquee={marquee} t={t} />
            {/* How it works */}
            <InvitationSteps t={t} />
            {/* Designs */}
            <SiteShowcase page="invitation" themes={themes} tryDesigns={tryDesigns} />
            {/* Features */}
            <InvitationFeatures locale={locale} t={t} themes={themes} />
            {/* RSVP */}
            <InvitationRsvp locale={locale} t={t} />
            {/* Price */}
            <InvitationPrice t={t} />
            {/* Extras */}
            <InvitationExtras hrefs={hrefs} locale={locale} t={t} />
            {/* Questions */}
            <InvitationFaq price={openingPrice} t={t} />
            {/* Closing */}
            <InvitationClosing hasDesigns={showcaseOccasions(themes).length > 0} t={t} />
        </>
    );
}
