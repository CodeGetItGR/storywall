import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto } from '@/lib/api/types';
import { cheapest, type SiteOffer, siteOffers, type SitePrice, sitePrice } from '@/lib/site/prices';
import type { SiteProduct } from '@/lib/site/products';

export type InvitationAddonPrices = { qr: SitePrice | null; wishbook: SitePrice | null };

// What QR photos and the guest book add to an invitation's price: the two sold together, less the invitation alone.
// Social Feed isn't sold that way: it is the step up to "all four" (SiteBundle.feedUpgrade).
export function invitationAddonPrices(config: AppConfigResponseDto | null, locale: Locale): InvitationAddonPrices {
    const offers = config ? siteOffers(config) : [];
    const priceOf = (combination: SiteProduct, moduleKey: string) => sitePrice(addedAmounts(offers, combination, moduleKey), locale);
    return { qr: priceOf('INVITATION_QR', 'gallery'), wishbook: priceOf('INVITATION_BOOK', 'wishbook') };
}

// One per event type that sells both, since each type has its own prices.
function addedAmounts(offers: SiteOffer[], combination: SiteProduct, moduleKey: string) {
    return [...new Set(offers.map((offer) => offer.eventType))].flatMap((eventType) => {
        const ofType = offers.filter((offer) => offer.eventType === eventType);
        const alone = cheapest(ofType.filter((offer) => offer.product === 'INVITATION'));
        const together = cheapest(ofType.filter((offer) => offer.product === combination && offer.moduleKeys.includes(moduleKey)));
        if (!alone || !together || alone.currency !== together.currency) return [];
        const amountMinor = together.amountMinor - alone.amountMinor;
        return amountMinor > 0 ? [{ amountMinor, currency: together.currency }] : [];
    });
}
