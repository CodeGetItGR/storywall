import type { PriceTableProduct, PriceTableRowDto } from '@/lib/api/types';
import { SINGLE_PRODUCTS, SIZED_TABLE_PRODUCTS } from '@/lib/priceTableDraft';

const ORDER: readonly PriceTableProduct[] = [...SINGLE_PRODUCTS, ...SIZED_TABLE_PRODUCTS];

// The rows by product, in the order of the screen: those without sizes first, as in the drawer.
export function priceTableGroups(rows: PriceTableRowDto[]): { product: PriceTableProduct; rows: PriceTableRowDto[] }[] {
    return ORDER.flatMap((product) => {
        const own = rows.filter((row) => row.product === product).sort((left, right) => (left.guests ?? 0) - (right.guests ?? 0));
        return own.length > 0 ? [{ product, rows: own }] : [];
    });
}
