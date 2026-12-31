import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto, EventTypeConvention } from '@/lib/api/types';
import { setupConfig } from '@/lib/invitationSetup/config';
import { TRIAL_PLAN_MODULES, trialPlans } from '@/lib/invitationTrial/plans';
import { type SiteOffer, siteOffers, type SitePrice, sitePrice } from '@/lib/site/prices';
import { SHOWCASE_EVENT_TYPES } from '@/lib/site/showcase';
import { showsTryDesign } from '@/lib/tryDesignRelease';

// The event types whose designs have the button, each with the price beside it. null: the price isn't known.
export type TryDesigns = Partial<Record<EventTypeConvention, SitePrice | null>>;

// Only what Publish offers. A tool switched off in admin counts as missing.
function tryOffers(config: AppConfigResponseDto): SiteOffer[] {
    const offers = siteOffers({ ...config, planTiers: trialPlans(config.planTiers) });
    return offers.filter(({ moduleKeys }) => TRIAL_PLAN_MODULES.every((key) => moduleKeys.includes(key)));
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
