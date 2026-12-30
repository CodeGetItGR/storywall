import { InvitationClosing } from '@/components/site/invitation/InvitationClosing';
import { InvitationExtras } from '@/components/site/invitation/InvitationExtras';
import { InvitationFeatures } from '@/components/site/invitation/InvitationFeatures';
import { InvitationHero } from '@/components/site/invitation/InvitationHero';
import { InvitationPrice } from '@/components/site/invitation/InvitationPrice';
import { InvitationRsvp } from '@/components/site/invitation/InvitationRsvp';
import { InvitationSteps } from '@/components/site/invitation/InvitationSteps';
import { INVITATION_RICH, type InvitationText } from '@/components/site/invitation/richText';
import { SiteFaq } from '@/components/site/shared/SiteFaq';
import { SiteShowcase } from '@/components/site/shared/SiteShowcase';
import type { Locale } from '@/i18n/config';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { siteFaqItems } from '@/lib/site/faq';
import type { InvitationExtra, MarqueeItem } from '@/lib/site/invitationPage';
import type { SitePrices } from '@/lib/site/prices';
import { showcaseOccasions } from '@/lib/site/showcase';
import type { TryDesigns } from '@/lib/site/tryDesign';
import type { FaqEntry } from '@/lib/structuredData';

type InvitationViewProps = {
    extras: InvitationExtra[];
    locale: Locale;
    marquee: MarqueeItem[];
    prices: SitePrices;
    t: InvitationText;
    themes: readonly InvitationThemeCardDto[];
    tryDesigns: TryDesigns;
};

// Every section of the invitation page, in the board's order. A price box stands where other pages have the plans.
export function InvitationView({ extras, locale, marquee, prices, t, themes, tryDesigns }: InvitationViewProps) {
    const price = prices.products.INVITATION ?? null;
    const priceText = price && (price.from ? t('faq.priceFrom', { amount: price.label }) : price.label);

    return (
        <>
            {/* Hero */}
            <InvitationHero locale={locale} marquee={marquee} price={price} t={t} />
            {/* How it works */}
            <InvitationSteps t={t} />
            {/* Designs */}
            <SiteShowcase page="invitation" themes={themes} tryDesigns={tryDesigns} />
            {/* Features */}
            <InvitationFeatures locale={locale} t={t} themes={themes} />
            {/* RSVP */}
            <InvitationRsvp locale={locale} t={t} />
            {/* Price */}
            <InvitationPrice price={price} t={t} />
            {/* Extras */}
            <InvitationExtras bundle={prices.bundle} extras={extras} locale={locale} t={t} />
            {/* Questions */}
            <SiteFaq
                heading={t.rich('faq.heading', INVITATION_RICH)}
                items={siteFaqItems(t.raw('faq.items') as FaqEntry[], priceText)}
                size="product"
            />
            {/* Closing */}
            <InvitationClosing hasDesigns={showcaseOccasions(themes).length > 0} t={t} />
        </>
    );
}
