import { SITE_PRODUCTS, type SiteProduct } from '@/lib/site/products';

// The four products to pick from. Every other one is several of them bought together.
export const SINGLE_PRODUCTS = ['INVITATION', 'FEED', 'QR', 'WISHBOOK'] as const satisfies readonly SiteProduct[];
export type SingleProduct = (typeof SINGLE_PRODUCTS)[number];

// What each one is made of. Social Feed brings QR photos and the guest book, so "all four" is two parts.
const PARTS: Record<SiteProduct, readonly SingleProduct[]> = {
    INVITATION: ['INVITATION'],
    FEED: ['FEED'],
    QR: ['QR'],
    WISHBOOK: ['WISHBOOK'],
    QR_WISHBOOK: ['QR', 'WISHBOOK'],
    INVITATION_QR: ['INVITATION', 'QR'],
    INVITATION_BOOK: ['INVITATION', 'WISHBOOK'],
    INVITATION_QR_BOOK: ['INVITATION', 'QR', 'WISHBOOK'],
    ALL: ['INVITATION', 'FEED'],
};
const BRINGS: Partial<Record<SingleProduct, readonly SingleProduct[]>> = { FEED: ['QR', 'WISHBOOK'] };

export function productParts(product: SiteProduct): readonly SingleProduct[] {
    return PARTS[product];
}

// Whether it comes with another picked product, at no extra price.
export function isIncluded(product: SingleProduct, picked: readonly SingleProduct[]): boolean {
    return picked.some((other) => BRINGS[other]?.includes(product));
}

// The one product that is all of these. Null when nothing is picked.
export function productOf(picked: readonly SingleProduct[]): SiteProduct | null {
    const paid = SINGLE_PRODUCTS.filter((product) => picked.includes(product) && !isIncluded(product, picked));
    return SITE_PRODUCTS.find((product) => PARTS[product].length === paid.length && PARTS[product].every((part) => paid.includes(part))) ?? null;
}

// Something on sale for one event type. guests: how many it takes; null when it has no guest limit.
export type SoldProduct = { product: SiteProduct; guests: number | null; amountMinor: number; currency: string };

const limitOf = ({ guests }: SoldProduct) => guests ?? Infinity;

// The numbers of guests a product is sold for, from the smallest: the slider's stops.
export function guestStops(sold: readonly SoldProduct[], product: SiteProduct): number[] {
    const limits = sold.flatMap((entry) => (entry.product === product && entry.guests !== null ? [entry.guests] : []));
    return [...new Set(limits)].sort((left, right) => left - right);
}

// The one that takes this many guests, the smallest that fits. Without a number, the smallest there is.
export function soldFor<Sold extends SoldProduct>(sold: readonly Sold[], product: SiteProduct, guests: number | null): Sold | null {
    const fits = sold
        .filter((entry) => entry.product === product && limitOf(entry) >= (guests ?? 0))
        .sort((left, right) => limitOf(left) - limitOf(right) || left.amountMinor - right.amountMinor);
    return fits[0] ?? null;
}

// parts: what each picked product costs alone. Null when one isn't sold alone, so there is nothing to compare with.
// discountMinor: what buying them together takes off.
export type PickedPrice<Sold extends SoldProduct = SoldProduct> = {
    sold: Sold;
    parts: { product: SingleProduct; amountMinor: number }[] | null;
    discountMinor: number;
};

// The price of any combination. The total is always the one the server set; nothing is calculated but the difference.
export function pickedPrice<Sold extends SoldProduct>(
    sold: readonly Sold[],
    picked: readonly SingleProduct[],
    guests: number | null,
): PickedPrice<Sold> | null {
    const product = productOf(picked);
    const together = product && soldFor(sold, product, guests);
    if (!together) return null;
    const alone = PARTS[product].map((part) => ({ product: part, sold: soldFor(sold, part, guests) }));
    const parts = alone.flatMap((part) =>
        part.sold?.currency === together.currency ? [{ product: part.product, amountMinor: part.sold.amountMinor }] : [],
    );
    if (parts.length < alone.length) return { sold: together, parts: null, discountMinor: 0 };
    const sum = parts.reduce((total, { amountMinor }) => total + amountMinor, 0);
    return { sold: together, parts, discountMinor: Math.max(0, sum - together.amountMinor) };
}
