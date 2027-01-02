import type {
    PriceLineDto,
    PriceSettingsDto,
    PriceTableOldPlanDto,
    PriceTableProduct,
    PriceTableRefusalDto,
    PriceTableResponseDto,
    PriceTableReviewDto,
    PriceTableRowDto,
    TypedPricesDto,
} from '@/lib/api/types';

export const GB = 1024 ** 3;

// Made-up prices, in the shapes of the server's own examples (price-tables-fe-integration.md). Every package is what the
// server works out for these numbers.
export const PRICE_SETTINGS: PriceSettingsDto = {
    version: 1,
    prices: { wishbookAmountMinor: 1_999, twoPercent: 10, threePercent: 15, withFeedPercent: 15, extensionPercent: 60 },
};

export const WEDDING_PRICES: TypedPricesDto = {
    invitationAmountMinor: 6_999,
    qrAmountMinor: 2_999,
    storageBytes: 100 * GB,
    feed: { from: 100, firstAmountMinor: 5_999, every: 100, addAmountMinor: 500, to: 500 },
};

export const NO_PRICES: TypedPricesDto = {
    invitationAmountMinor: null,
    qrAmountMinor: null,
    storageBytes: null,
    feed: { from: null, firstAmountMinor: null, every: null, addAmountMinor: null, to: null },
};

function lineFixture(
    product: PriceTableProduct,
    guests: number | null,
    sumAmountMinor: number,
    percent: number,
    priceAmountMinor: number,
): PriceLineDto {
    // 60% of the price, ending in ,99.
    const extensionPriceAmountMinor = Math.round((priceAmountMinor * 0.6 + 1) / 100) * 100 - 1;
    return { product, guests, sumAmountMinor, percent, priceAmountMinor, extensionPriceAmountMinor };
}

export const WEDDING_LINES: PriceLineDto[] = [
    lineFixture('INVITATION', null, 6_999, 0, 6_999),
    lineFixture('QR', null, 2_999, 0, 2_999),
    lineFixture('WISHBOOK', null, 1_999, 0, 1_999),
    lineFixture('QR_WISHBOOK', null, 4_998, 10, 4_499),
    lineFixture('INVITATION_QR', null, 9_998, 10, 8_999),
    lineFixture('INVITATION_BOOK', null, 8_998, 10, 8_099),
    lineFixture('INVITATION_QR_BOOK', null, 11_997, 15, 10_199),
    lineFixture('FEED', 100, 5_999, 0, 5_999),
    lineFixture('FEED', 200, 6_499, 0, 6_499),
    lineFixture('FEED', 300, 6_999, 0, 6_999),
    lineFixture('FEED', 400, 7_499, 0, 7_499),
    lineFixture('FEED', 500, 7_999, 0, 7_999),
    lineFixture('ALL', 100, 12_998, 15, 10_999),
    lineFixture('ALL', 200, 13_498, 15, 11_499),
    lineFixture('ALL', 300, 13_998, 15, 11_899),
    lineFixture('ALL', 400, 14_498, 15, 12_299),
    lineFixture('ALL', 500, 14_998, 15, 12_699),
];

export function rowFixture(product: PriceTableProduct, overrides: Partial<PriceTableRowDto> = {}): PriceTableRowDto {
    const guests = overrides.guests ?? null;
    return {
        product,
        guests,
        code: `WEDDING_${product}${guests === null ? '' : `_${guests}`}`,
        storageBytes: 100 * GB,
        priceAmountMinor: 3_000,
        extensionPriceAmountMinor: 1_500,
        lastPriceAmountMinor: null,
        status: 'LIVE',
        paidEvents: 0,
        ...overrides,
    };
}

export function emptyRowFixture(product: PriceTableProduct, guests: number | null = null): PriceTableRowDto {
    return rowFixture(product, {
        guests,
        code: null,
        storageBytes: null,
        priceAmountMinor: null,
        extensionPriceAmountMinor: null,
        status: 'NO_PRICE',
    });
}

export function rowsOf(lines: PriceLineDto[], overrides: Partial<PriceTableRowDto> = {}): PriceTableRowDto[] {
    return lines.map(({ product, guests, priceAmountMinor, extensionPriceAmountMinor }) =>
        rowFixture(product, { guests, priceAmountMinor, extensionPriceAmountMinor, ...overrides }),
    );
}

export function oldPlanFixture(code: string, overrides: Partial<PriceTableOldPlanDto> = {}): PriceTableOldPlanDto {
    return {
        id: `plan-${code.toLowerCase()}`,
        code,
        name: code[0] + code.slice(1).toLowerCase(),
        product: null,
        guests: 250,
        storageBytes: 20 * GB,
        priceAmountMinor: 9_900,
        currency: 'EUR',
        paidEvents: 0,
        onSale: false,
        assignable: false,
        replacedAt: '2026-12-30T01:38:27Z',
        ...overrides,
    };
}

export function priceTableFixture(overrides: Partial<PriceTableResponseDto> = {}): PriceTableResponseDto {
    return {
        eventType: 'WEDDING',
        version: 'v1',
        status: 'ON_SALE',
        currency: 'EUR',
        months: 12,
        prices: WEDDING_PRICES,
        rows: rowsOf(WEDDING_LINES),
        oldPlans: [oldPlanFixture('BASIC', { paidEvents: 12 }), oldPlanFixture('PLUS', { paidEvents: 5 }), oldPlanFixture('PRO', { paidEvents: 2 })],
        canRestore: true,
        discountCodes: [],
        addons: [],
        ...overrides,
    };
}

export const NEW_PRICE_TABLE = priceTableFixture({
    status: 'NONE',
    prices: NO_PRICES,
    rows: (['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'QR_WISHBOOK', 'ALL'] as const).map((product) => emptyRowFixture(product)),
    oldPlans: [oldPlanFixture('BASIC', { onSale: true, assignable: true, replacedAt: null })],
    canRestore: false,
});

export function refusalFixture(code: PriceTableRefusalDto['code'], overrides: Partial<PriceTableRefusalDto> = {}): PriceTableRefusalDto {
    return {
        code,
        eventType: 'WEDDING',
        field: null,
        product: null,
        guests: null,
        otherProduct: null,
        otherGuests: null,
        kind: null,
        minimumAmountMinor: null,
        currency: null,
        campaignName: null,
        planCode: null,
        problems: null,
        ...overrides,
    };
}

export function reviewFixture(overrides: Partial<PriceTableReviewDto> = {}): PriceTableReviewDto {
    return {
        eventType: 'WEDDING',
        version: 'v1',
        replacesTable: true,
        goesOnSale: [],
        goesOffSale: [],
        changed: [],
        refusals: [],
        paidEventsWithoutUpgrade: 0,
        discountCodes: [],
        addons: [],
        lines: WEDDING_LINES,
        ranges: [
            { field: 'INVITATION', min: 2_999, max: null, refusedBy: [] },
            { field: 'QR', min: 1_499, max: 4_299, refusedBy: [] },
            { field: 'FEED_FIRST', min: 5_499, max: null, refusedBy: [] },
            { field: 'FEED_STEP', min: 118, max: null, refusedBy: [] },
        ],
        ...overrides,
    };
}

// Codes and add-ons left on plans that are off sale.
export const OLD_PLANS_ONLY = {
    discountCodes: [{ id: 'code-1', code: 'MARIA10', name: 'Partner rate', collaboratorId: 'partner-1', planCodes: ['BASIC', 'PLUS'] }],
    addons: [{ id: 'addon-1', code: 'EXTRA_WISHES', name: 'Extra wishes', collaboratorId: null, planCodes: ['PRO'] }],
};
