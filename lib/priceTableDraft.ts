import { bytesToGb } from '@/lib/adminEvents';
import type { PriceTableProduct, PriceTableRequestDto, PriceTableRequestRowDto, PriceTableResponseDto, PriceTableRowDto } from '@/lib/api/types';
import { hundredthsToTyped, parseTypedHundredths, parseTypedWhole } from '@/lib/typedAmount';

export type SizedProduct = Extract<PriceTableProduct, 'FEED' | 'ALL'>;
export type PriceTableField = 'storage' | 'price' | 'extension';

// One row as typed.
export type PriceTableRowDraft = Record<PriceTableField, string>;
// Social Feed and all four share their sizes, so the guests are typed once.
export type PriceTableSizeDraft = { id: string; guests: string; rows: Partial<Record<SizedProduct, PriceTableRowDraft>> };
export type PriceTableDraft = {
    singles: Partial<Record<PriceTableProduct, PriceTableRowDraft>>;
    sizes: PriceTableSizeDraft[];
};
// sizeId is null for a product without sizes.
export type PriceTableRowRef = { sizeId: string | null; product: PriceTableProduct };

// The invitation sold together with other products, and what each one is made of.
const COMBINATION_PARTS = {
    INVITATION_QR: ['INVITATION', 'QR'],
    INVITATION_BOOK: ['INVITATION', 'WISHBOOK'],
    INVITATION_QR_BOOK: ['INVITATION', 'QR', 'WISHBOOK'],
} as const;
export type CombinationProduct = keyof typeof COMBINATION_PARTS;

export function isCombination(product: PriceTableProduct): product is CombinationProduct {
    return product in COMBINATION_PARTS;
}

export const SINGLE_PRODUCTS = ['INVITATION', 'QR', 'WISHBOOK', 'QR_WISHBOOK', 'INVITATION_QR', 'INVITATION_BOOK', 'INVITATION_QR_BOOK'] as const;
export const SIZED_TABLE_PRODUCTS = ['FEED', 'ALL'] as const;
export const PRICE_TABLE_FIELDS = ['storage', 'price', 'extension'] as const;
export const MAX_SIZES = 4;
export const MAX_GUESTS = 1_000_000;

const BYTES_PER_GB = 1024 ** 3;
const EMPTY_ROW: PriceTableRowDraft = { storage: '', price: '', extension: '' };

const savedSizeId = (guests: number | null) => `saved-${guests ?? 'none'}`;

function rowDraft(row: PriceTableRowDto | undefined, locale: string): PriceTableRowDraft {
    const typed = (amount: number | null | undefined) => (amount === null || amount === undefined ? '' : hundredthsToTyped(amount, locale));
    return {
        storage: row?.storageBytes ? typed(Math.round(bytesToGb(row.storageBytes) * 100)) : '',
        price: typed(row?.priceAmountMinor),
        extension: typed(row?.extensionPriceAmountMinor),
    };
}

// The saved table, as the drawer shows it in its fields.
export function priceTableDraft(table: PriceTableResponseDto, locale: string): PriceTableDraft {
    const singles: PriceTableDraft['singles'] = {};
    for (const product of SINGLE_PRODUCTS) {
        const row = table.rows.find((candidate) => candidate.product === product);
        if (row) singles[product] = rowDraft(row, locale);
    }
    const products = sizedProducts(table);
    const guests = [...new Set(table.rows.filter((row) => products.some((product) => product === row.product)).map((row) => row.guests))];
    const sizes = guests
        .sort((left, right) => (left ?? 0) - (right ?? 0))
        .map((count) => ({
            id: savedSizeId(count),
            guests: count === null ? '' : String(count),
            rows: Object.fromEntries(
                products.map((product) => [
                    product,
                    rowDraft(
                        table.rows.find((row) => row.product === product && row.guests === count),
                        locale,
                    ),
                ]),
            ),
        }));
    return { singles, sizes };
}

// Which of the two products with sizes the event type can sell.
function sizedProducts(table: PriceTableResponseDto): SizedProduct[] {
    return SIZED_TABLE_PRODUCTS.filter((product) => table.rows.some((row) => row.product === product));
}

export function isDraftChanged(draft: PriceTableDraft, table: PriceTableResponseDto, locale: string): boolean {
    return JSON.stringify(draft) !== JSON.stringify(priceTableDraft(table, locale));
}

export function setRowField(draft: PriceTableDraft, { sizeId, product }: PriceTableRowRef, field: PriceTableField, value: string): PriceTableDraft {
    if (sizeId === null) return { ...draft, singles: { ...draft.singles, [product]: { ...(draft.singles[product] ?? EMPTY_ROW), [field]: value } } };
    return {
        ...draft,
        sizes: draft.sizes.map((size) =>
            size.id === sizeId
                ? { ...size, rows: { ...size.rows, [product]: { ...(size.rows[product as SizedProduct] ?? EMPTY_ROW), [field]: value } } }
                : size,
        ),
    };
}

// What the products inside a combination come to, in hundredths. Null while one of their numbers is missing or unreadable.
function combinationSums(draft: PriceTableDraft, product: CombinationProduct): Record<PriceTableField, number> | null {
    const sums = { storage: 0, price: 0, extension: 0 };
    for (const part of COMBINATION_PARTS[product]) {
        for (const field of PRICE_TABLE_FIELDS) {
            const hundredths = parseTypedHundredths(draft.singles[part]?.[field] ?? '');
            if (hundredths === null) return null;
            sums[field] += hundredths;
        }
    }
    return sums;
}

export function canAddUp(draft: PriceTableDraft, product: CombinationProduct): boolean {
    return combinationSums(draft, product) !== null;
}

// Fills a combination's row with the sum of its products' rows.
export function addUpCombination(draft: PriceTableDraft, product: CombinationProduct, locale: string): PriceTableDraft {
    const sums = combinationSums(draft, product);
    if (!sums) return draft;
    const row = {
        storage: hundredthsToTyped(sums.storage, locale),
        price: hundredthsToTyped(sums.price, locale),
        extension: hundredthsToTyped(sums.extension, locale),
    };
    return { ...draft, singles: { ...draft.singles, [product]: row } };
}

export function setGuests(draft: PriceTableDraft, sizeId: string, guests: string): PriceTableDraft {
    return { ...draft, sizes: draft.sizes.map((size) => (size.id === sizeId ? { ...size, guests } : size)) };
}

export function canAddSize(draft: PriceTableDraft): boolean {
    return draft.sizes.length > 0 && draft.sizes.length < MAX_SIZES;
}

export function addSize(draft: PriceTableDraft): PriceTableDraft {
    if (!canAddSize(draft)) return draft;
    const numbers = draft.sizes.map((size) => Number(/^new-(\d+)$/.exec(size.id)?.[1] ?? 0));
    const rows = Object.fromEntries(Object.keys(draft.sizes[0].rows).map((product) => [product, EMPTY_ROW]));
    return { ...draft, sizes: [...draft.sizes, { id: `new-${Math.max(...numbers) + 1}`, guests: '', rows }] };
}

export function canRemoveSize(draft: PriceTableDraft): boolean {
    return draft.sizes.length > 1;
}

export function removeSize(draft: PriceTableDraft, sizeId: string): PriceTableDraft {
    return canRemoveSize(draft) ? { ...draft, sizes: draft.sizes.filter((size) => size.id !== sizeId) } : draft;
}

type DraftRow = PriceTableRowRef & { guests: string | null; values: PriceTableRowDraft };

function draftRows(draft: PriceTableDraft): DraftRow[] {
    return [
        ...SINGLE_PRODUCTS.flatMap((product) => {
            const values = draft.singles[product];
            return values ? [{ sizeId: null, product, guests: null, values }] : [];
        }),
        ...draft.sizes.flatMap((size) =>
            SIZED_TABLE_PRODUCTS.flatMap((product) => {
                const values = size.rows[product];
                return values ? [{ sizeId: size.id, product, guests: size.guests, values }] : [];
            }),
        ),
    ];
}

export function rowFieldId({ sizeId, product }: PriceTableRowRef, field: PriceTableField): string {
    return `${sizeId ?? ''}:${product}:${field}`;
}

export function guestsFieldId(sizeId: string): string {
    return `${sizeId}:guests`;
}

function guestsOf(typed: string | null): number | null {
    const guests = parseTypedWhole(typed ?? '');
    return guests !== null && guests > 0 && guests <= MAX_GUESTS ? guests : null;
}

function gbToBytes(typed: string): number | null {
    const hundredths = parseTypedHundredths(typed);
    const bytes = hundredths === null ? null : Math.round((hundredths / 100) * BYTES_PER_GB);
    return bytes === null || Number.isSafeInteger(bytes) ? bytes : null;
}

const FIELD_PARSERS: Record<PriceTableField, (typed: string) => number | null> = {
    storage: gbToBytes,
    price: parseTypedHundredths,
    extension: parseTypedHundredths,
};

// The fields holding something that can't be read as a number, top to bottom. An empty one is fine: no price is a choice.
export function priceTableDraftErrors(draft: PriceTableDraft): string[] {
    const errors = new Set<string>();
    for (const row of draftRows(draft)) {
        if (row.sizeId !== null && row.guests?.trim() && guestsOf(row.guests) === null) errors.add(guestsFieldId(row.sizeId));
        for (const field of PRICE_TABLE_FIELDS) {
            if (row.values[field].trim() && FIELD_PARSERS[field](row.values[field]) === null) errors.add(rowFieldId(row, field));
        }
    }
    return [...errors];
}

// What the server is asked to review or save. `table` is the one the draft was made from.
export function priceTableRequest(draft: PriceTableDraft, table: PriceTableResponseDto): PriceTableRequestDto {
    const rows = draftRows(draft).flatMap((row): PriceTableRequestRowDto[] => {
        const guests = guestsOf(row.guests);
        const priceAmountMinor = parseTypedHundredths(row.values.price);
        if (priceAmountMinor === null && guests === null) return [];
        return [
            {
                product: row.product,
                guests,
                storageBytes: savedBytes(row, table) ?? gbToBytes(row.values.storage),
                priceAmountMinor,
                extensionPriceAmountMinor: parseTypedHundredths(row.values.extension),
            },
        ];
    });
    return { version: table.version, rows };
}

// The field rounds to two decimals, so one that still says what it said keeps the plan's exact bytes.
function savedBytes(row: DraftRow, table: PriceTableResponseDto): number | null {
    const saved = table.rows.find(
        (candidate) => candidate.product === row.product && (row.sizeId === null || savedSizeId(candidate.guests) === row.sizeId),
    );
    return saved && rowDraft(saved, ',').storage.replace(',', '.') === row.values.storage.trim().replace(',', '.') ? saved.storageBytes : null;
}

function rebaseRow(mine: PriceTableRowDraft | undefined, before: PriceTableRowDraft | undefined, after: PriceTableRowDraft): PriceTableRowDraft {
    if (!mine) return after;
    const pick = (field: PriceTableField) => (mine[field] !== (before ?? EMPTY_ROW)[field] ? mine[field] : after[field]);
    return { storage: pick('storage'), price: pick('price'), extension: pick('extension') };
}

function rebaseSize(mine: PriceTableSizeDraft, before: PriceTableSizeDraft | undefined, after: PriceTableSizeDraft): PriceTableSizeDraft {
    return {
        id: after.id,
        guests: before && mine.guests === before.guests ? after.guests : mine.guests,
        rows: Object.fromEntries(
            SIZED_TABLE_PRODUCTS.flatMap((product) => {
                const row = after.rows[product];
                return row ? [[product, rebaseRow(mine.rows[product], before?.rows[product], row)]] : [];
            }),
        ),
    };
}

// The draft on top of a newer table: what was typed stays, and everything else is what the newer table says, so saving
// doesn't take back somebody else's change.
export function rebasePriceTableDraft(
    draft: PriceTableDraft,
    oldTable: PriceTableResponseDto,
    newTable: PriceTableResponseDto,
    locale: string,
): PriceTableDraft {
    const before = priceTableDraft(oldTable, locale);
    const after = priceTableDraft(newTable, locale);

    const singles: PriceTableDraft['singles'] = {};
    for (const product of SINGLE_PRODUCTS) {
        const row = after.singles[product];
        if (row) singles[product] = rebaseRow(draft.singles[product], before.singles[product], row);
    }

    const taken = new Set<string>();
    const kept = draft.sizes.flatMap((mine) => {
        const mineBefore = before.sizes.find((size) => size.id === mine.id);
        const mineAfter =
            after.sizes.find((size) => mineBefore && size.id === mine.id) ??
            after.sizes.find((size) => guestsOf(size.guests) !== null && guestsOf(size.guests) === guestsOf(mine.guests));
        if (mineAfter && !taken.has(mineAfter.id)) {
            taken.add(mineAfter.id);
            return [rebaseSize(mine, mineBefore, mineAfter)];
        }
        return mineBefore && JSON.stringify(mine) === JSON.stringify(mineBefore) ? [] : [mine];
    });
    const added = after.sizes.filter((size) => !taken.has(size.id) && !before.sizes.some((known) => known.id === size.id));
    const sizes = [...kept, ...added].slice(0, Math.max(kept.length, MAX_SIZES));
    return { singles, sizes: sizes.length > 0 ? sizes : after.sizes };
}
