import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { planRequirementsOf } from '@/lib/__fixtures__/planRequirements';
import type { AppConfigResponseDto, CoverageOptionResponseDto, EventTypeConvention, PlanTierResponseDto } from '@/lib/api/types';
import { SITE_CONFIG_WITH_BIRTHDAYS } from '@/lib/site/__fixtures__/siteConfig';
import { openingSale, saleFor } from '@/lib/site/eventType';
import { formatSiteAmount, NO_SITE_PRICES, sitePrices, siteSales } from '@/lib/site/prices';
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
        product,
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

// What the pages open with.
const opening = (current: AppConfigResponseDto | null, locale: 'el' | 'en' = 'en') => sitePrices(openingSale(siteSales(current)), locale);

describe('siteSales', () => {
    it("lists the event types on sale in the site's order, each with its own prices only", () => {
        const sales = siteSales(config([makePlan('INVITATION', 6900, BAPTISM), makePlan('INVITATION', 7500), makePlan('QR', 3900)]));
        expect(sales.map(({ eventType, sold }) => [eventType, sold.map(({ amountMinor }) => amountMinor)])).toEqual([
            ['WEDDING', [7500, 3900]],
            ['BAPTISM', [6900]],
        ]);
    });

    it('never counts an old plan, which the server gives no product', () => {
        expect(siteSales(config([makePlan('ALL', 4999, { product: null })]))).toEqual([]);
        expect(siteSales(SITE_CONFIG_WITH_BIRTHDAYS).map(({ eventType }) => eventType)).toEqual(['WEDDING', 'BIRTHDAY']);
    });

    it('leaves out an event type that sells only packages of two or three, which have no card', () => {
        expect(siteSales(config([makePlan('QR_WISHBOOK', 4499)]))).toEqual([]);
    });

    it('sends the browser prices and nothing else of a plan', () => {
        const [sale] = siteSales(config([makePlan('FEED', 5999, { maxMembers: 100 })]));
        expect(sale).toEqual({
            eventType: 'WEDDING',
            sold: [{ product: 'FEED', guests: 100, amountMinor: 5999, currency: 'EUR' }],
            photoSpace: null,
        });
    });

    it('is empty without the config', () => {
        expect(siteSales(null)).toEqual([]);
    });
});

describe('sitePrices products', () => {
    it('has no prices without a sale', () => {
        expect(sitePrices(null, 'en')).toBe(NO_SITE_PRICES);
    });

    it('is the price of one event type, exact while another costs less', () => {
        const plans = [makePlan('INVITATION', 7500), makePlan('INVITATION', 6900, BAPTISM)];
        const sales = siteSales(config(plans));
        expect(sitePrices(saleFor(sales, 'wedding'), 'en').products.INVITATION).toEqual({
            amountMinor: 7500,
            currency: 'EUR',
            label: '€75',
            from: false,
        });
        expect(sitePrices(saleFor(sales, 'baptism'), 'el').products.INVITATION).toMatchObject({ label: '69€', from: false });
    });

    it('says "from" only where the price goes up with the guests', () => {
        const { products } = sitePrices(saleFor(siteSales(SITE_CONFIG_WITH_BIRTHDAYS), 'birthday'), 'el');
        expect(products).toMatchObject({
            INVITATION: { label: '29,99€', from: false },
            FEED: { label: '44,99€', from: true },
            QR: { label: '14,99€', from: false },
            WISHBOOK: { label: '19,99€', from: false },
            ALL: { label: '63,99€', from: true },
        });
    });

    it('takes the price of 12 months, the length the pages promise', () => {
        const plan = makePlan('QR', 5900, {
            initialOptions: [makeOption(3900, { months: 3 }), makeOption(5900), makeOption(1000, { active: false })],
        });
        const short = makePlan('FEED', 8900, { initialOptions: [makeOption(8900, { months: 2 })] });
        const { products } = opening(config([plan, short]));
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
        expect(opening(config([plan]))).toEqual(NO_SITE_PRICES);
    });

    it('includes a running sale', () => {
        const plan = makePlan('QR', 4000, { discountPercent: 25 });
        expect(opening(config([plan])).products.QR).toMatchObject({ amountMinor: 3000, label: '€30', from: false });
    });

    it('ignores a sale that has ended', () => {
        const plan = makePlan('QR', 4000, { discountPercent: 25, discountEndsAt: '2026-12-01T00:00:00Z' });
        expect(opening(config([plan])).products.QR).toMatchObject({ amountMinor: 4000 });
    });

    it.each([
        ['save_my_date', ['FEED', 'QR']],
        ['posts', ['INVITATION', 'QR']],
        // Social Feed goes on without its album.
        ['gallery', ['INVITATION', 'FEED', 'ALL']],
    ])('sells nothing that needs %s while it is switched off', (off, left) => {
        const plans = [makePlan('INVITATION', 7500), makePlan('FEED', 8900), makePlan('QR', 5900), makePlan('ALL', 13900)];
        const { products } = opening(config(plans, { modules: MODULES.ALL.filter((key) => key !== off) }));
        expect(Object.keys(products)).toEqual(left);
    });

    it("tells about how much fits in the photo space, in the language's digits", () => {
        const sales = siteSales(SITE_CONFIG_WITH_BIRTHDAYS);
        expect(sitePrices(saleFor(sales, 'wedding'), 'en').photoSpace).toEqual({ photos: '17,920', videos: '341' });
        expect(sitePrices(saleFor(sales, 'birthday'), 'el').photoSpace).toEqual({ photos: '2.680', videos: '51' });
    });
});

describe('sitePrices bundle', () => {
    it('compares "all four" with the invitation and Social Feed', () => {
        const plans = [makePlan('INVITATION', 7500), makePlan('FEED', 8900), makePlan('ALL', 13900)];
        expect(opening(config(plans)).bundle).toEqual({
            now: { amountMinor: 13900, currency: 'EUR', label: '€139', from: false },
            before: '€164',
            saving: '€25',
        });
    });

    it('compares the same number of guests', () => {
        const { bundle } = sitePrices(saleFor(siteSales(SITE_CONFIG_WITH_BIRTHDAYS), 'birthday'), 'el');
        expect(bundle).toMatchObject({ now: { label: '63,99€', from: true }, before: '74,98€', saving: '10,99€' });
    });

    it('takes nothing from another event type', () => {
        const plans = [makePlan('INVITATION', 6900, BAPTISM), makePlan('FEED', 7900, BAPTISM), makePlan('ALL', 13900)];
        expect(opening(config(plans)).bundle).toMatchObject({ now: { label: '€139' }, before: null, saving: null });
    });

    it('strikes no price when one of the two is not sold alone, or buying them apart is not dearer', () => {
        expect(opening(config([makePlan('INVITATION', 7500), makePlan('ALL', 13900)])).bundle).toMatchObject({ before: null, saving: null });
        expect(opening(config([makePlan('FEED', 8900), makePlan('ALL', 13900)])).bundle).toMatchObject({ before: null, saving: null });
        const cheap = [makePlan('INVITATION', 5000), makePlan('FEED', 8900), makePlan('ALL', 13900)];
        expect(opening(config(cheap)).bundle).toMatchObject({ before: null, saving: null });
    });

    it('is null while "all four" is not on sale', () => {
        expect(opening(config([makePlan('INVITATION', 7500), makePlan('FEED', 8900)])).bundle).toBeNull();
    });
});

describe('sitePrices addons', () => {
    it('is what each product adds to the invitation, already discounted', () => {
        const { addons } = sitePrices(saleFor(siteSales(SITE_CONFIG_WITH_BIRTHDAYS), 'birthday'), 'el');
        expect(addons).toMatchObject({
            FEED: { label: '34€', from: true },
            QR: { label: '10€', from: false },
            WISHBOOK: { label: '15€', from: false },
        });
    });

    it('counts the sales that run on either', () => {
        const plans = [makePlan('INVITATION', 8000, { discountPercent: 50 }), makePlan('INVITATION_BOOK', 10000, { discountPercent: 10 })];
        expect(opening(config(plans)).addons.WISHBOOK).toMatchObject({ label: '€50' });
    });

    it.each([
        ['off sale', { isAssignable: false }],
        ['sold for another length only', { initialOptions: [makeOption(9000, { months: 3 })] }],
        ['in another currency', { priceCurrency: 'USD' }],
        ['no dearer than the invitation', { initialOptions: [makeOption(7500)] }],
    ])('has none for a combination that is %s', (_, overrides) => {
        const plans = [makePlan('INVITATION', 7500), makePlan('INVITATION_QR', 11900, overrides)];
        expect(opening(config(plans)).addons.QR).toBeNull();
    });

    it('has none without the invitation alone', () => {
        expect(opening(config([makePlan('QR', 3900), makePlan('INVITATION_QR', 11900)])).addons).toEqual(NO_SITE_PRICES.addons);
    });
});
