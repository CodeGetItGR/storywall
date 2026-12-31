import type {
    PriceTableNoticeDto,
    PriceTableOldPlanDto,
    PriceTableProduct,
    PriceTableRefusalDto,
    PriceTableResponseDto,
    PriceTableReviewDto,
    PriceTableRowDto,
} from '@/lib/api/types';

export const GB = 1024 ** 3;

// Made-up prices, in the shapes of the server's own examples (price-tables-fe-integration.md).
export function rowFixture(product: PriceTableProduct, overrides: Partial<PriceTableRowDto> = {}): PriceTableRowDto {
    const guests = overrides.guests ?? null;
    return {
        product,
        guests,
        code: `WEDDING_${product}${guests === null ? '' : `_${guests}`}`,
        storageBytes: 15 * GB,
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
        rows: [
            rowFixture('INVITATION', { storageBytes: 5 * GB, paidEvents: 4 }),
            rowFixture('FEED', { guests: 100, priceAmountMinor: 5_000, paidEvents: 7 }),
            rowFixture('FEED', { guests: 200, priceAmountMinor: 7_000, storageBytes: 25 * GB, paidEvents: 2 }),
            rowFixture('QR', { paidEvents: 1 }),
            emptyRowFixture('WISHBOOK'),
            rowFixture('QR_WISHBOOK', { priceAmountMinor: 4_490 }),
            rowFixture('ALL', { guests: 100, priceAmountMinor: 7_500, paidEvents: 3 }),
            rowFixture('ALL', { guests: 200, priceAmountMinor: 123_450, storageBytes: 25 * GB }),
        ],
        oldPlans: [oldPlanFixture('BASIC', { paidEvents: 12 }), oldPlanFixture('PLUS', { paidEvents: 5 }), oldPlanFixture('PRO', { paidEvents: 2 })],
        canRestore: true,
        discountCodes: [],
        addons: [],
        ...overrides,
    };
}

// A table whose server also sells the invitation in combinations. None has a price yet.
export function combinationTableFixture(): PriceTableResponseDto {
    const table = priceTableFixture();
    const combinations = (['INVITATION_QR', 'INVITATION_BOOK', 'INVITATION_QR_BOOK'] as const).map((product) => emptyRowFixture(product));
    return { ...table, rows: [...table.rows, ...combinations] };
}

export const NEW_PRICE_TABLE = priceTableFixture({
    status: 'NONE',
    rows: (['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'QR_WISHBOOK', 'ALL'] as const).map((product) => emptyRowFixture(product)),
    oldPlans: [oldPlanFixture('BASIC', { onSale: true, assignable: true, replacedAt: null })],
    canRestore: false,
});

export function refusalFixture(code: PriceTableRefusalDto['code'], overrides: Partial<PriceTableRefusalDto> = {}): PriceTableRefusalDto {
    return {
        code,
        eventType: 'WEDDING',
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

export function noticeFixture(code: PriceTableNoticeDto['code'], overrides: Partial<PriceTableNoticeDto> = {}): PriceTableNoticeDto {
    return { code, product: null, guests: null, count: null, ...overrides };
}

export function reviewFixture(overrides: Partial<PriceTableReviewDto> = {}): PriceTableReviewDto {
    return {
        eventType: 'WEDDING',
        version: 'v1',
        replacesTable: false,
        goesOnSale: [],
        goesOffSale: [],
        changed: [],
        refusals: [],
        notices: [],
        discountCodes: [],
        addons: [],
        ...overrides,
    };
}

// A first save: everything goes on sale, and the old plans go off.
export const FIRST_REVIEW = reviewFixture({
    goesOnSale: [
        { code: 'WEDDING_INVITATION', name: null, product: 'INVITATION', guests: null, storageBytes: 5 * GB, priceAmountMinor: 3_000, paidEvents: 0 },
        { code: 'WEDDING_FEED_100', name: null, product: 'FEED', guests: 100, storageBytes: 15 * GB, priceAmountMinor: 5_000, paidEvents: 0 },
        { code: 'WEDDING_ALL_100', name: null, product: 'ALL', guests: 100, storageBytes: 15 * GB, priceAmountMinor: 7_000, paidEvents: 0 },
    ],
    goesOffSale: [
        { code: 'BASIC', name: 'Basic', product: null, guests: 50, storageBytes: 2 * GB, priceAmountMinor: 4_900, paidEvents: 12 },
        { code: 'PLUS', name: 'Plus', product: null, guests: 250, storageBytes: 20 * GB, priceAmountMinor: 9_900, paidEvents: 5 },
        { code: 'PRO', name: 'Pro', product: null, guests: 2_000, storageBytes: 100 * GB, priceAmountMinor: 17_900, paidEvents: 1 },
    ],
    notices: [
        noticeFixture('NO_PRICE', { product: 'WISHBOOK' }),
        noticeFixture('NO_EXTENSION_PRICE', { product: 'INVITATION' }),
        noticeFixture('NO_EXTENSION_PRICE', { product: 'ALL', guests: 100 }),
        noticeFixture('ALL_NOT_CHEAPER', { guests: 100 }),
        noticeFixture('PAID_EVENTS_WITHOUT_UPGRADE', { count: 6 }),
    ],
    discountCodes: [{ id: 'code-1', code: 'MARIA10', name: 'Partner rate', collaboratorId: 'partner-1', planCodes: ['BASIC', 'PLUS'] }],
    addons: [{ id: 'addon-1', code: 'EXTRA_WISHES', name: 'Extra wishes', collaboratorId: null, planCodes: ['PRO'] }],
});

// An edit: a price and a storage change, and a table the server would refuse.
export const REFUSED_REVIEW = reviewFixture({
    replacesTable: true,
    changed: [
        {
            code: 'WEDDING_QR',
            product: 'QR',
            guests: null,
            paidEvents: 3,
            before: { storageBytes: 15 * GB, priceAmountMinor: 3_000, extensionPriceAmountMinor: 1_500 },
            after: { storageBytes: 20 * GB, priceAmountMinor: 3_490, extensionPriceAmountMinor: null },
        },
    ],
    refusals: [
        refusalFixture('MUST_COST_MORE', { product: 'ALL', guests: 100, otherProduct: 'FEED', otherGuests: 100 }),
        refusalFixture('NEEDS_MORE_STORAGE', { product: 'ALL', guests: 100, otherProduct: 'FEED', otherGuests: 100 }),
        refusalFixture('PRICE_TOO_LOW', { product: 'QR', kind: 'EXTENSION', minimumAmountMinor: 50, currency: 'EUR' }),
    ],
});
