import type { PriceField, PriceTableProduct, PriceTableResponseDto, PriceTableReviewDto, SharedPricesDto } from '@/lib/api/types';
import { hundredthsToTyped, parseTypedHundredths, parseTypedWhole } from '@/lib/typedAmount';

// The three blocks of numbers every event type shares, each edited on its own.
export const SHARED_PRICE_BLOCKS = ['wishbook', 'discounts', 'extension'] as const;
export type SharedPriceBlock = (typeof SHARED_PRICE_BLOCKS)[number];

export type SharedPriceKey = keyof SharedPricesDto;
export type SharedPriceForm = Record<SharedPriceKey, string>;
export type SharedPriceFieldInfo = { key: SharedPriceKey; field: PriceField; kind: 'money' | 'percent'; min: number; max: number };

const FIELDS: Record<SharedPriceBlock, SharedPriceFieldInfo[]> = {
    wishbook: [{ key: 'wishbookAmountMinor', field: 'WISHBOOK', kind: 'money', min: 1, max: 1_000_000 }],
    discounts: [
        { key: 'twoPercent', field: 'TWO_PRODUCTS', kind: 'percent', min: 0, max: 59 },
        { key: 'threePercent', field: 'THREE_PRODUCTS', kind: 'percent', min: 0, max: 59 },
        { key: 'withFeedPercent', field: 'WITH_FEED', kind: 'percent', min: 0, max: 59 },
    ],
    extension: [{ key: 'extensionPercent', field: 'EXTENSION', kind: 'percent', min: 1, max: 100 }],
};

export function sharedPriceFields(block: SharedPriceBlock): SharedPriceFieldInfo[] {
    return FIELDS[block];
}

// What a block changes for each event type: a product's price, or what 12 more months of it cost.
export type SharedPriceColumn = { product: PriceTableProduct; isExtension: boolean };

const column = (product: PriceTableProduct, isExtension = false): SharedPriceColumn => ({ product, isExtension });
export const SHARED_PRICE_COLUMNS: Record<SharedPriceBlock, SharedPriceColumn[]> = {
    wishbook: [column('INVITATION_BOOK'), column('INVITATION_QR_BOOK')],
    discounts: [column('INVITATION_QR'), column('INVITATION_QR_BOOK'), column('ALL')],
    extension: [column('INVITATION', true), column('FEED', true), column('ALL', true)],
};

export function sharedPriceForm(prices: SharedPricesDto, block: SharedPriceBlock, locale: string): Partial<SharedPriceForm> {
    return Object.fromEntries(
        FIELDS[block].map(({ key, kind }) => [key, kind === 'money' ? hundredthsToTyped(prices[key], locale) : String(prices[key])]),
    );
}

export type ReadSharedPriceForm = { prices: SharedPricesDto | null; unreadable: SharedPriceKey[] };

// All of the shared numbers, with this block's as typed.
export function readSharedPriceForm(form: Partial<SharedPriceForm>, saved: SharedPricesDto, block: SharedPriceBlock): ReadSharedPriceForm {
    const unreadable: SharedPriceKey[] = [];
    const prices = { ...saved };
    for (const { key, kind, min, max } of FIELDS[block]) {
        const value = (kind === 'money' ? parseTypedHundredths : parseTypedWhole)((form[key] ?? '').replace('%', ''));
        if (value === null || value < min || value > max) unreadable.push(key);
        else prices[key] = value;
    }
    return { prices: unreadable.length > 0 ? null : prices, unreadable };
}

export function isSharedPriceChanged(prices: SharedPricesDto, saved: SharedPricesDto): boolean {
    return (Object.keys(saved) as SharedPriceKey[]).some((key) => prices[key] !== saved[key]);
}

export type SharedPriceRow = {
    eventType: string;
    // One per column. `isFrom`: the lowest of several sizes.
    cells: { product: PriceTableProduct; beforeMinor: number | null; afterMinor: number | null; isFrom: boolean }[];
};

// Each event type's prices in the block's columns, now and after a save. Sold in sizes: the first one.
export function sharedPriceRows(block: SharedPriceBlock, tables: PriceTableResponseDto[], reviews: PriceTableReviewDto[]): SharedPriceRow[] {
    return tables.map((table) => {
        const lines = reviews.find(({ eventType }) => eventType === table.eventType)?.lines ?? [];
        const cells = SHARED_PRICE_COLUMNS[block].map(({ product, isExtension }) => {
            const field = isExtension ? 'extensionPriceAmountMinor' : 'priceAmountMinor';
            const now = firstSize(table.rows.filter((row) => row.product === product && row.status === 'LIVE'));
            const next = firstSize(lines.filter((line) => line.product === product));
            return {
                product,
                beforeMinor: now?.[field] ?? null,
                afterMinor: next?.[field] ?? null,
                isFrom: table.rows.filter((row) => row.product === product && row.status === 'LIVE').length > 1,
            };
        });
        return { eventType: table.eventType, cells };
    });
}

function firstSize<T extends { guests: number | null }>(rows: T[]): T | undefined {
    return [...rows].sort((left, right) => (left.guests ?? 0) - (right.guests ?? 0))[0];
}
