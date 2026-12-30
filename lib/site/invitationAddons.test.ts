import { describe, expect, it } from 'vitest';

import type { AppConfigResponseDto, PaidServiceResponseDto } from '@/lib/api/types';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import { invitationAddonPrices } from '@/lib/site/invitationAddons';

function addon(grantsModuleKey: string, priceAmountMinor: number, overrides: Partial<PaidServiceResponseDto> = {}): PaidServiceResponseDto {
    return {
        id: `${grantsModuleKey}-${priceAmountMinor}`,
        code: grantsModuleKey,
        kind: 'MODULE_UNLOCK',
        name: grantsModuleKey,
        description: null,
        sortOrder: 0,
        isAssignable: true,
        isPublic: true,
        priceAmountMinor,
        priceCurrency: 'EUR',
        billingPeriod: 'ONE_TIME',
        grantsStorageBytes: null,
        grantsModuleKey,
        planTierIds: [],
        ...overrides,
    };
}

const withAddons = (...paidServices: PaidServiceResponseDto[]): AppConfigResponseDto => ({ ...SITE_CONFIG, paidServices });
const NONE = { qr: null, wishbook: null };

describe('invitationAddonPrices', () => {
    it('reads what QR photos and the guest book cost on an invitation', () => {
        const prices = invitationAddonPrices(withAddons(addon('gallery', 5900), addon('wishbook', 4900)), 'el');
        expect(prices.qr).toMatchObject({ label: '59€', from: false });
        expect(prices.wishbook).toMatchObject({ label: '49€', from: false });
    });

    it('takes the lowest price and says "from" when they differ', () => {
        const prices = invitationAddonPrices(withAddons(addon('gallery', 5900), addon('gallery', 3900)), 'en');
        expect(prices.qr).toMatchObject({ label: '€39', from: true });
    });

    it('leaves out what is hidden, off sale or meant for another plan', () => {
        const hidden = withAddons(
            addon('gallery', 5900, { isPublic: false }),
            addon('gallery', 5900, { isAssignable: false }),
            addon('wishbook', 4900, { planTierIds: ['plan-FEED'] }),
        );
        expect(invitationAddonPrices(hidden, 'en')).toEqual(NONE);
    });

    it('has no price without an invitation on sale for 12 months', () => {
        const services = [addon('gallery', 5900)];
        const noInvitation = SITE_CONFIG.planTiers.filter((plan) => plan.code !== 'INVITATION');
        expect(invitationAddonPrices({ ...SITE_CONFIG, planTiers: noInvitation, paidServices: services }, 'en')).toEqual(NONE);
        const threeMonths = SITE_CONFIG.planTiers.map((plan) => ({
            ...plan,
            initialOptions: plan.initialOptions.map((option) => ({ ...option, months: 3 })),
        }));
        expect(invitationAddonPrices({ ...SITE_CONFIG, planTiers: threeMonths, paidServices: services }, 'en')).toEqual(NONE);
    });

    it('has no price for an event type that is switched off', () => {
        const config = { ...withAddons(addon('gallery', 5900)), eventTypes: [] };
        expect(invitationAddonPrices(config, 'en')).toEqual(NONE);
    });

    it('has none without the config or without paid services in it', () => {
        expect(invitationAddonPrices(null, 'en')).toEqual(NONE);
        expect(invitationAddonPrices(SITE_CONFIG, 'en')).toEqual(NONE);
    });
});
