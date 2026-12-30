import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto, PaidServiceResponseDto } from '@/lib/api/types';
import { enabledModuleKeys, publicAssignableModuleUnlocks } from '@/lib/planModules';
import { liveInitialOptions, publicAssignablePlans } from '@/lib/planTiers';
import { SITE_MONTHS, sitePrice, type SitePrice } from '@/lib/site/prices';
import { planProduct } from '@/lib/site/products';

export type InvitationAddonPrices = { qr: SitePrice | null; wishbook: SitePrice | null };

// What QR photos and the guest book cost when added to an invitation. Social Feed isn't sold on its own there: it is
// the step up to "all four" (SiteBundle.feedUpgrade).
export function invitationAddonPrices(config: AppConfigResponseDto | null, locale: Locale): InvitationAddonPrices {
    const services = config ? invitationServices(config) : [];
    const priceOf = (moduleKey: string) =>
        sitePrice(
            services
                .filter((service) => service.grantsModuleKey === moduleKey)
                .map(({ priceAmountMinor, priceCurrency }) => ({ amountMinor: priceAmountMinor, currency: priceCurrency })),
            locale,
        );
    return { qr: priceOf('gallery'), wishbook: priceOf('wishbook') };
}

// Everything sold on top of an invitation that is itself on sale.
function invitationServices(config: AppConfigResponseDto): PaidServiceResponseDto[] {
    const enabledTypes = new Set(config.eventTypes.filter((type) => type.isEnabled).map((type) => type.eventTypeKey));
    return publicAssignablePlans(config.planTiers, 'EVENT')
        .filter(
            (plan) =>
                plan.eventTypeKey &&
                enabledTypes.has(plan.eventTypeKey) &&
                planProduct({ moduleKeys: enabledModuleKeys(plan.moduleKeys, config.modules) }) === 'INVITATION' &&
                liveInitialOptions(plan).some((option) => option.months === SITE_MONTHS),
        )
        .flatMap((plan) => publicAssignableModuleUnlocks(config.paidServices ?? [], config.modules, plan));
}
