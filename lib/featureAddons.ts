import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';
import type {
    EventAddonDto,
    EventModuleResponseDto,
    EventStatus,
    PaidServiceResponseDto,
    PlanTierResponseDto,
    PlatformModuleResponseDto,
} from '@/lib/api/types';
import { bringerOf } from '@/lib/includedModules';
import { publicAssignableModuleUnlocks } from '@/lib/planModules';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

// How the event buys feature add-ons (KAN-82): a live event pays for them on their own,
// a draft adds them to its activation payment. Any other state can't change them.
export type FeatureAddonMode = 'checkout' | 'draft' | null;

export function featureAddonMode(eventStatus: EventStatus | null | undefined): FeatureAddonMode {
    if (eventStatus === 'ACTIVE') return 'checkout';
    if (eventStatus === 'DRAFT') return 'draft';
    return null;
}

export type FeatureAddonOffer = {
    service: PaidServiceResponseDto;
    // A draft's opt-in, removable until it's paid. A live event's owned add-ons aren't offered.
    added: boolean;
    // A draft's opt-in its plan no longer sells: only listed so it can be taken off, as the activation still charges it.
    retired?: true;
};

/**
 * The feature add-ons the Add-ons page offers: public, assignable module unlocks sold on the
 * event's plan for a module the plan lacks. A module the event already has (bought, or granted
 * by an admin) isn't offered again; on a draft, its own opt-ins stay listed so they can be removed,
 * even one the plan stopped selling.
 */
export function featureAddonOffers({
    paidServices,
    platformModules,
    plan,
    eventModules,
    ownedAddons,
    mode,
}: {
    paidServices: PaidServiceResponseDto[];
    platformModules: PlatformModuleResponseDto[];
    plan: PlanTierResponseDto | null | undefined;
    eventModules: EventModuleResponseDto[];
    ownedAddons: EventAddonDto[];
    mode: FeatureAddonMode;
}): FeatureAddonOffer[] {
    if (!mode) return [];

    const ownedCodes = new Set(ownedAddons.map((addon) => addon.code));
    const coveredModules = new Set(
        eventModules.filter((module_) => module_.isIncluded ?? module_.isEnabled).map((module_) => module_.moduleKey as string),
    );

    const sold = publicAssignableModuleUnlocks(paidServices, platformModules, plan);
    const offers = sold.flatMap((service): FeatureAddonOffer[] => {
        const owned = ownedCodes.has(service.code);
        if (owned) return mode === 'draft' ? [{ service, added: true }] : [];
        if (service.grantsModuleKey && coveredModules.has(service.grantsModuleKey)) return [];
        return [{ service, added: false }];
    });
    if (mode !== 'draft' || !plan) return offers;

    const soldCodes = new Set(sold.map((service) => service.code));
    const retired = ownedAddons
        .filter((addon) => !soldCodes.has(addon.code))
        .map((addon) => paidServices.find((service) => service.code === addon.code) ?? uncataloguedUnlock(addon, plan))
        // A recurring add-on isn't a feature, and what the plan includes isn't charged.
        .filter((service) => service.kind === 'MODULE_UNLOCK' && !(service.grantsModuleKey && plan.moduleKeys.includes(service.grantsModuleKey)))
        .map((service): FeatureAddonOffer => ({ service, added: true, retired: true }));
    return [...offers, ...retired];
}

// An opt-in an admin has since archived or hidden: the public catalogue no longer has it, only the event's billing does.
function uncataloguedUnlock(addon: EventAddonDto, plan: PlanTierResponseDto): PaidServiceResponseDto {
    return {
        id: addon.code,
        code: addon.code,
        kind: 'MODULE_UNLOCK',
        name: addon.name,
        description: null,
        sortOrder: 0,
        isAssignable: false,
        isPublic: false,
        priceAmountMinor: addon.priceAmountMinor ?? 0,
        priceCurrency: plan.priceCurrency ?? 'EUR',
        billingPeriod: addon.billingPeriod,
        grantsStorageBytes: null,
        grantsModuleKey: null,
        planTierIds: [],
    };
}

// The catalogue total of the picked add-ons: no promotion or code applies to them.
export function featureAddonsTotalMinor(services: PaidServiceResponseDto[]): number {
    return services.reduce((sum, service) => sum + service.priceAmountMinor, 0);
}

// The offered add-ons a ticked one brings, like RSVP with the invitation. They come with it, so they aren't bought too.
export function broughtFeatureAddons(offers: FeatureAddonOffer[], codes: ReadonlySet<string>): ReadonlySet<string> {
    const services = offers.filter((offer) => !offer.added).map((offer) => offer.service);
    const ticked = services.filter((service) => codes.has(service.code)).flatMap(({ grantsModuleKey }) => grantsModuleKey ?? []);
    const brought = services.filter(({ grantsModuleKey }) => grantsModuleKey && bringerOf(grantsModuleKey, ticked) !== null);
    return new Set(brought.map((service) => service.code));
}

// The ticked codes to buy, kept in catalogue order and limited to what's still offered.
export function pickedFeatureAddons(offers: FeatureAddonOffer[], codes: ReadonlySet<string>): PaidServiceResponseDto[] {
    const brought = broughtFeatureAddons(offers, codes);
    const isPicked = ({ added, service }: FeatureAddonOffer) => !added && codes.has(service.code) && !brought.has(service.code);
    return offers.filter(isPicked).map((offer) => offer.service);
}

// The Save my date add-on sold on this plan, if any (KAN-82).
export function saveMyDateAddon(
    paidServices: PaidServiceResponseDto[],
    platformModules: PlatformModuleResponseDto[],
    plan: PlanTierResponseDto | null | undefined,
): PaidServiceResponseDto | null {
    return (
        publicAssignableModuleUnlocks(paidServices, platformModules, plan).find((service) => service.grantsModuleKey === SAVE_MY_DATE_MODULE_KEY) ??
        null
    );
}

export type AddonsStorageArea = 'purchase' | 'empty' | 'inactive' | null;

/**
 * What the Add-ons page shows for storage packs. A live event with no packs on its plan says so
 * only when it has no features for sale either; while the features are still loading, or could
 * not be read, it shows nothing rather than a line that may be wrong.
 */
export function addonsStorageArea({
    eventStatus,
    storagePackCount,
    featuresOffered,
    featuresSettled,
}: {
    eventStatus: EventStatus | null;
    storagePackCount: number;
    featuresOffered: boolean;
    featuresSettled: boolean;
}): AddonsStorageArea {
    if (eventStatus !== 'ACTIVE') return 'inactive';
    if (storagePackCount > 0) return 'purchase';
    if (!featuresSettled || featuresOffered) return null;
    return 'empty';
}

// Refusals that mean the offer list is out of date: the event already has the module, or the plan no longer sells it.
const STALE_OFFER_CODES = new Set<number | string>([
    ERROR_CODES.MODULE_ALREADY_GRANTED,
    ERROR_CODES.PAID_SERVICE_NOT_PURCHASABLE,
    ERROR_CODES.PAID_SERVICE_NOT_ON_PLAN,
]);

export function isStaleOfferRefusal(error: unknown): boolean {
    const code = getErrorCode(error);
    return code !== undefined && STALE_OFFER_CODES.has(code);
}
