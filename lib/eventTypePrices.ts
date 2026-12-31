import type {
    PlatformEventTypeResponseDto,
    PriceLineDto,
    PriceTableProduct,
    PriceTableResponseDto,
    PriceTableReviewDto,
    PriceTableRowDto,
} from '@/lib/api/types';

export type EventTypeState = 'HIDDEN' | 'ON_SALE' | 'OLD_PLANS' | 'NOT_ON_SALE';

// OLD_PLANS: it still sells the plans made by hand.
export function eventTypeState({ isEnabled }: Pick<PlatformEventTypeResponseDto, 'isEnabled'>, table: PriceTableResponseDto): EventTypeState {
    if (!isEnabled) return 'HIDDEN';
    if (table.status === 'ON_SALE') return 'ON_SALE';
    return table.oldPlans.some((plan) => plan.onSale) ? 'OLD_PLANS' : 'NOT_ON_SALE';
}

function liveRows(table: PriceTableResponseDto, product: PriceTableProduct): PriceTableRowDto[] {
    return table.rows
        .filter((row) => row.product === product && row.status === 'LIVE' && row.priceAmountMinor !== null)
        .sort((left, right) => (left.guests ?? 0) - (right.guests ?? 0));
}

// What a plan on sale costs now. Null when it isn't.
export function livePrice(table: PriceTableResponseDto, product: PriceTableProduct, guests: number | null): number | null {
    return liveRows(table, product).find((row) => row.guests === guests)?.priceAmountMinor ?? null;
}

// A product sold in sizes: its lowest price, and the guests of its first and last size.
export type SizedPrice = { amountMinor: number; fewest: number | null; most: number | null; isFrom: boolean };

function sizedPrice(table: PriceTableResponseDto, product: 'FEED' | 'ALL'): SizedPrice | null {
    const rows = liveRows(table, product);
    if (rows.length === 0) return null;
    return {
        amountMinor: Math.min(...rows.map((row) => row.priceAmountMinor!)),
        fewest: rows[0].guests,
        most: rows[rows.length - 1].guests,
        isFrom: rows.length > 1,
    };
}

export type EventTypePrices = {
    invitation: number | null;
    qr: number | null;
    storageBytes: number | null;
    wishbook: number | null;
    feed: SizedPrice | null;
    // `savesMinor`: against the invitation and the first size of Social Feed bought apart.
    all: (SizedPrice & { savesMinor: number | null }) | null;
};

// An event type's row in the list. Null: none of its prices is on sale.
export function eventTypePrices(table: PriceTableResponseDto): EventTypePrices | null {
    if (table.status !== 'ON_SALE') return null;
    const invitation = livePrice(table, 'INVITATION', null);
    const feed = sizedPrice(table, 'FEED');
    const all = sizedPrice(table, 'ALL');
    const apart = invitation !== null && all && feed?.fewest === all.fewest ? invitation + feed.amountMinor : null;
    return {
        invitation,
        qr: livePrice(table, 'QR', null),
        storageBytes: table.prices.storageBytes,
        wishbook: livePrice(table, 'WISHBOOK', null),
        feed,
        all: all && { ...all, savesMinor: apart === null ? null : apart - all.amountMinor },
    };
}

// How many of the type's own prices a save changes, puts on sale or takes off. Wishbook alone isn't one of them: its price
// is the same for every event.
export function changedPriceCount(table: PriceTableResponseDto, lines: PriceLineDto[]): number {
    const key = (row: { product: PriceTableProduct; guests: number | null }) => `${row.product}:${row.guests ?? ''}`;
    const before = new Map(
        table.rows.filter((row) => row.status === 'LIVE' && row.product !== 'WISHBOOK').map((row) => [key(row), row.priceAmountMinor]),
    );
    const after = new Map(lines.filter((line) => line.product !== 'WISHBOOK').map((line) => [key(line), line.priceAmountMinor]));
    return [...new Set([...before.keys(), ...after.keys()])].filter((id) => before.get(id) !== after.get(id)).length;
}

// Paid events on plans that get less photo space. They keep what they bought.
export function eventsKeepingSpace(review: PriceTableReviewDto): number {
    return review.changed
        .filter(({ before, after }) => (after.storageBytes ?? 0) < (before.storageBytes ?? 0))
        .reduce((sum, { paidEvents }) => sum + paidEvents, 0);
}

export function onSaleTables(tables: PriceTableResponseDto[]): PriceTableResponseDto[] {
    return tables.filter((table) => table.status === 'ON_SALE');
}
