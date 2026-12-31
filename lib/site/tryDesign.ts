import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto, EventTypeConvention } from '@/lib/api/types';
import { setupConfig } from '@/lib/invitationSetup/config';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';
import { type SiteOffer, siteOffers, type SitePrice, sitePrice } from '@/lib/site/prices';
import { SHOWCASE_EVENT_TYPES } from '@/lib/site/showcase';
import { showsTryDesign } from '@/lib/tryDesignRelease';

// The event types whose designs have the button, each with the price beside it. null: the price isn't known.
export type TryDesigns = Partial<Record<EventTypeConvention, SitePrice | null>>;

// What a plan needs for Publish to offer it.
const INVITATION_MODULES = [SAVE_MY_DATE_MODULE_KEY, 'schedule', 'rsvp'];

function tryOffers(config: AppConfigResponseDto): SiteOffer[] {
    return siteOffers(config).filter(({ moduleKeys }) => INVITATION_MODULES.every((key) => moduleKeys.includes(key)));
}

/** The lowest live 12-month price of a plan with save_my_date, schedule and rsvp, per event type. */
export function tryPrices(config: AppConfigResponseDto | null, locale: Locale): Partial<Record<EventTypeConvention, SitePrice>> {
    const offers = config ? tryOffers(config) : [];
    const prices: Partial<Record<EventTypeConvention, SitePrice>> = {};
    for (const { eventType } of offers) {
        if (prices[eventType]) continue;
        const price = sitePrice(
            offers.filter((offer) => offer.eventType === eventType),
            locale,
        );
        if (price) prices[eventType] = price;
    }
    return prices;
}

/** The type has a setup guide and, when the config is known, such a plan on sale. Never while /try is hidden. */
export function canTryDesign(type: EventTypeConvention, config: AppConfigResponseDto | null): boolean {
    if (!showsTryDesign() || !setupConfig(type)) return false;
    return !config || tryOffers(config).some((offer) => offer.eventType === type);
}

export function tryDesigns(config: AppConfigResponseDto | null, locale: Locale): TryDesigns {
    const prices = tryPrices(config, locale);
    return Object.fromEntries(SHOWCASE_EVENT_TYPES.filter((type) => canTryDesign(type, config)).map((type) => [type, prices[type] ?? null]));
}
