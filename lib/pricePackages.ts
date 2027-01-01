import type { PriceLineDto, PriceTableProduct } from '@/lib/api/types';
import type { PriceFormKey } from '@/lib/priceForm';

export type PricePart = 'invitation' | 'qr' | 'wishbook';
export type PricePackage = {
    product: PriceTableProduct;
    // Its products bought apart, in the order they are named.
    parts: { part: PricePart; amountMinor: number }[];
    sumMinor: number;
    percent: number;
    amountMinor: number;
};

const SINGLES: Record<PricePart, PriceTableProduct> = { invitation: 'INVITATION', qr: 'QR', wishbook: 'WISHBOOK' };
const PACKAGES: [PriceTableProduct, PricePart[]][] = [
    ['INVITATION_QR', ['invitation', 'qr']],
    ['INVITATION_BOOK', ['invitation', 'wishbook']],
    ['QR_WISHBOOK', ['qr', 'wishbook']],
    ['INVITATION_QR_BOOK', ['invitation', 'qr', 'wishbook']],
];

const lineOf = (lines: PriceLineDto[], product: PriceTableProduct) => lines.find((line) => line.product === product);

// The packages without Social Feed that these prices sell.
export function pricePackages(lines: PriceLineDto[]): PricePackage[] {
    return PACKAGES.flatMap(([product, parts]) => {
        const line = lineOf(lines, product);
        if (!line) return [];
        return [
            {
                product,
                parts: parts.map((part) => ({ part, amountMinor: lineOf(lines, SINGLES[part])?.priceAmountMinor ?? 0 })),
                sumMinor: line.sumAmountMinor,
                percent: line.percent,
                amountMinor: line.priceAmountMinor,
            },
        ];
    });
}

export type PriceStop = { guests: number; feedMinor: number; sumMinor: number | null; allMinor: number | null };

// Each stop of the guest slider: Social Feed alone, and with the invitation. Percent null: no invitation is sold.
export function priceStops(lines: PriceLineDto[]): { percent: number | null; stops: PriceStop[] } {
    const all = lines.filter(({ product }) => product === 'ALL');
    const stops = lines
        .filter(({ product, guests }) => product === 'FEED' && guests !== null)
        .sort((left, right) => left.guests! - right.guests!)
        .map(({ guests, priceAmountMinor }) => {
            const together = all.find((line) => line.guests === guests);
            return {
                guests: guests!,
                feedMinor: priceAmountMinor,
                sumMinor: together?.sumAmountMinor ?? null,
                allMinor: together?.priceAmountMinor ?? null,
            };
        });
    return { percent: all[0]?.percent ?? null, stops };
}

const FEED_KEYS: readonly (PriceFormKey | null)[] = ['from', 'first', 'every', 'add', 'to'];

export function isInPackage(key: PriceFormKey | null, { parts }: PricePackage): boolean {
    return parts.some(({ part }) => part === key);
}

export function isInStops(key: PriceFormKey | null): boolean {
    return key === 'invitation' || FEED_KEYS.includes(key);
}
