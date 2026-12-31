import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { planRequirementsOf } from '@/lib/__fixtures__/planRequirements';
import type { AppConfigResponseDto, CoverageOptionResponseDto, EventTypeConvention, PlanTierResponseDto } from '@/lib/api/types';
import { formatSiteAmount, sitePrices } from '@/lib/site/prices';
import type { SiteProduct } from '@/lib/site/products';

const MODULES: Record<SiteProduct, string[]> = {
    INVITATION: ['save_my_date'],
    FEED: ['posts', 'gallery', 'wishbook'],
    QR: ['gallery'],
    WISHBOOK: ['wishbook'],
    QR_WISHBOOK: ['gallery', 'wishbook'],
    INVITATION_QR: ['save_my_date', 'gallery'],
    INVITATION_BOOK: ['save_my_date', 'wishbook'],
    INVITATION_QR_BOOK: ['save_my_date', 'gallery', 'wishbook'],
    ALL: ['posts', 'gallery', 'wishbook', 'save_my_date'],
};

function makeOption(priceAmountMinor: number, overrides: Partial<CoverageOptionResponseDto> = {}): CoverageOptionResponseDto {
    return {
        id: `opt-${priceAmountMinor}`,
        kind: 'INITIAL',
        months: 12,
        priceAmountMinor,
        promoPriceAmountMinor: null,
        sortOrder: 0,
        active: true,
        ...overrides,
    };
}

function makePlan(product: SiteProduct, priceAmountMinor: number, overrides: Partial<PlanTierResponseDto> = {}): PlanTierResponseDto {
    return {
        id: `plan-${product}-${priceAmountMinor}`,
        code: product,
        scope: 'EVENT',
        name: product,
        description: null,
        sortOrder: 0,
        isDefault: false,
        isAssignable: true,
        isPublic: true,
        isGiftable: true,
        storageBytes: null,
        maxMembers: null,
        priceAmountMinor: null,
        priceCurrency: 'EUR',
        billingPeriod: 'ONE_TIME',
        discountPercent: null,
        discountLabel: null,
        discountStartsAt: null,
        discountEndsAt: null,
        moduleKeys: MODULES[product],
        paidModules: [],
        moduleConfigs: null,
        eventTypeKey: 'WEDDING',
        sharedGroupKey: null,
        initialOptions: [makeOption(priceAmountMinor)],
        extensionOptions: [],
        requirements: planRequirementsOf(MODULES[product]),
        ...overrides,
    };
}

function config(
    planTiers: PlanTierResponseDto[],
    {
        enabled = ['WEDDING', 'BAPTISM'],
        modules = MODULES.ALL,
    }: {
        enabled?: EventTypeConvention[];
        modules?: string[];
    } = {},
): AppConfigResponseDto {
    return {
        planTiers,
        eventTypes: (['WEDDING', 'BAPTISM', 'BIRTHDAY'] as const).map((eventTypeKey) => ({
            eventTypeKey,
            isEnabled: enabled.includes(eventTypeKey),
        })),
        modules: MODULES.ALL.map((moduleKey) => ({ moduleKey, isEnabled: modules.includes(moduleKey) })),
    } as unknown as AppConfigResponseDto;
}

const BAPTISM = { eventTypeKey: 'BAPTISM' } as const;

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T12:00:00Z'));
});

afterEach(() => {
    vi.useRealTimers();
});

describe('formatSiteAmount', () => {
    it('puts the euro sign where each language does', () => {
        expect(formatSiteAmount(6900, 'EUR', 'en')).toBe('€69');
        expect(formatSiteAmount(6900, 'EUR', 'el')).toBe('69€');
    });

    it('shows decimals only when there are cents', () => {
        expect(formatSiteAmount(3950, 'EUR', 'en')).toBe('€39.50');
        expect(formatSiteAmount(3950, 'EUR', 'el')).toBe('39,50€');
    });

    it('writes other currencies as the language does', () => {
        expect(formatSiteAmount(6900, 'USD', 'en')).toBe('$69');
    });
});

describe('sitePrices products', () => {
    it('has no prices without config', () => {
        expect(sitePrices(null, 'en')).toEqual({ products: {}, bundle: null });
    });

    it('drops "from" when the product has one price', () => {
        const plans = [makePlan('INVITATION', 6900), makePlan('INVITATION', 6900, BAPTISM)];
        expect(sitePrices(config(plans), 'en').products.INVITATION).toEqual({ amountMinor: 6900, currency: 'EUR', label: '€69', from: false });
    });

    it('gives the cheapest price with "from" when prices differ', () => {
        const plans = [makePlan('INVITATION', 7500), makePlan('INVITATION', 6900, BAPTISM)];
        expect(sitePrices(config(plans), 'el').products.INVITATION).toEqual({ amountMinor: 6900, currency: 'EUR', label: '69€', from: true });
    });

    it('leaves out the lengths no longer on sale', () => {
        const plan = makePlan('QR', 3900, { initialOptions: [makeOption(3900), makeOption(5900), makeOption(1000, { active: false })] });
        expect(sitePrices(config([plan]), 'en').products.QR).toMatchObject({ amountMinor: 3900, from: true });
    });

    it('takes the price of 12 months, the length the pages promise', () => {
        const plan = makePlan('QR', 5900, { initialOptions: [makeOption(3900, { months: 3 }), makeOption(5900)] });
        const short = makePlan('FEED', 8900, { initialOptions: [makeOption(8900, { months: 2 })] });
        const { products } = sitePrices(config([plan, short]), 'en');
        expect(products.QR).toMatchObject({ amountMinor: 5900, from: false });
        expect(products.FEED).toBeUndefined();
    });

    it.each([
        ['private', { isPublic: false }],
        ['not for sale', { isAssignable: false }],
        ['without a length on sale', { initialOptions: [] }],
        ['without a currency', { priceCurrency: null }],
        ['of an event type that is off', { eventTypeKey: 'BIRTHDAY' }],
        ['of no event type', { eventTypeKey: null }],
    ] as const)('gives no price for a plan %s', (_, overrides) => {
        const plan = makePlan('QR', 3900, overrides as Partial<PlanTierResponseDto>);
        expect(sitePrices(config([plan]), 'en')).toEqual({ products: {}, bundle: null });
    });

    it('includes a running sale', () => {
        const plan = makePlan('QR', 4000, { discountPercent: 25 });
        expect(sitePrices(config([plan]), 'en').products.QR).toMatchObject({ amountMinor: 3000, label: '€30', from: false });
    });

    it('ignores a sale that has ended', () => {
        const plan = makePlan('QR', 4000, { discountPercent: 25, discountEndsAt: '2026-12-01T00:00:00Z' });
        expect(sitePrices(config([plan]), 'en').products.QR).toMatchObject({ amountMinor: 4000 });
    });

    it('sells a plan as what is left while one of its features is switched off', () => {
        const { products } = sitePrices(config([makePlan('ALL', 13900)], { modules: ['posts', 'gallery', 'wishbook'] }), 'en');
        expect(products.ALL).toBeUndefined();
        expect(products.FEED).toMatchObject({ amountMinor: 13900 });
    });
});

describe('sitePrices bundle', () => {
    it('compares "all four" with the invitation and Social Feed', () => {
        const plans = [makePlan('INVITATION', 7500), makePlan('FEED', 8900), makePlan('ALL', 13900)];
        expect(sitePrices(config(plans), 'en').bundle).toEqual({
            now: { amountMinor: 13900, currency: 'EUR', label: '€139', from: false },
            before: '€164',
            saving: '€25',
            feedUpgrade: '€64',
        });
    });

    it('compares the same while the combinations are on sale', () => {
        const plans = [makePlan('INVITATION', 7500), makePlan('FEED', 8900), makePlan('ALL', 13900)];
        const combinations = (['INVITATION_QR', 'INVITATION_BOOK', 'INVITATION_QR_BOOK'] as const).map((product, index) =>
            makePlan(product, 11900 + index * 100, { product }),
        );
        const without = sitePrices(config(plans), 'en');
        const { bundle, products } = sitePrices(config([...plans, ...combinations]), 'en');
        expect(bundle).toEqual(without.bundle);
        expect(products).toMatchObject(without.products);
        expect(products.INVITATION_QR).toMatchObject({ label: '€119', from: false });
    });

    it('takes every number from the event type with the cheapest "all four"', () => {
        const plans = [
            makePlan('INVITATION', 6900),
            makePlan('FEED', 7900),
            makePlan('ALL', 15900),
            makePlan('INVITATION', 7500, BAPTISM),
            makePlan('FEED', 8900, BAPTISM),
            makePlan('ALL', 13900, BAPTISM),
        ];
        expect(sitePrices(config(plans), 'en').bundle).toMatchObject({ now: { label: '€139', from: true }, before: '€164', feedUpgrade: '€64' });
    });

    it('compares nothing when that event type sells neither of the two', () => {
        const plans = [makePlan('INVITATION', 6900), makePlan('FEED', 7900), makePlan('ALL', 13900, BAPTISM)];
        expect(sitePrices(config(plans), 'en').bundle).toMatchObject({ before: null, feedUpgrade: null });
    });

    it('strikes no price when that event type lacks one of the two', () => {
        const noFeed = sitePrices(config([makePlan('INVITATION', 7500), makePlan('ALL', 13900)]), 'en').bundle;
        expect(noFeed).toMatchObject({ before: null, saving: null, feedUpgrade: '€64' });
        const noInvitation = sitePrices(config([makePlan('FEED', 8900), makePlan('ALL', 13900)]), 'en').bundle;
        expect(noInvitation).toMatchObject({ before: null, feedUpgrade: null });
    });

    it('picks the event type that sells both when several share the cheapest price', () => {
        const plans = [
            makePlan('ALL', 13900),
            makePlan('INVITATION', 7500, BAPTISM),
            makePlan('FEED', 8900, BAPTISM),
            makePlan('ALL', 13900, BAPTISM),
        ];
        expect(sitePrices(config(plans), 'en').bundle).toMatchObject({ before: '€164', feedUpgrade: '€64' });
    });

    it('strikes no price when buying the two apart is not dearer', () => {
        const plans = [makePlan('INVITATION', 5000), makePlan('FEED', 8900), makePlan('ALL', 13900)];
        expect(sitePrices(config(plans), 'en').bundle?.before).toBeNull();
    });

    it('shows no difference when "all four" costs no more than the invitation', () => {
        const plans = [makePlan('INVITATION', 7500), makePlan('ALL', 7500)];
        expect(sitePrices(config(plans), 'en').bundle?.feedUpgrade).toBeNull();
    });

    it('is null while "all four" is not on sale', () => {
        expect(sitePrices(config([makePlan('INVITATION', 7500), makePlan('FEED', 8900)]), 'en').bundle).toBeNull();
    });
});
