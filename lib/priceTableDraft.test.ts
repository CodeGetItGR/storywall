import { describe, expect, it } from 'vitest';

import {
    combinationTableFixture,
    emptyRowFixture,
    GB,
    NEW_PRICE_TABLE,
    priceTableFixture,
    rowFixture,
} from '@/components/admin/__fixtures__/priceTables';
import type { PriceTableResponseDto } from '@/lib/api/types';
import {
    addSize,
    addUpCombination,
    canAddSize,
    canAddUp,
    isDraftChanged,
    type PriceTableDraft,
    priceTableDraft,
    priceTableDraftErrors,
    priceTableRequest,
    rebasePriceTableDraft,
    removeSize,
    setGuests,
    setRowField,
} from '@/lib/priceTableDraft';

const table = priceTableFixture();
const rowsOf = (current: PriceTableResponseDto, draft = priceTableDraft(current, 'el')) => priceTableRequest(draft, current).rows;

describe('priceTableDraft', () => {
    it('types the saved table, with the sizes shared by Social Feed and all four', () => {
        const draft = priceTableDraft(table, 'el');
        expect(draft.singles.INVITATION).toEqual({ storage: '5', price: '30', extension: '15' });
        expect(draft.singles.QR_WISHBOOK?.price).toBe('44,90');
        expect(draft.singles.WISHBOOK).toEqual({ storage: '', price: '', extension: '' });
        expect(draft.sizes.map((size) => size.guests)).toEqual(['100', '200']);
        expect(draft.sizes[1].rows.ALL?.price).toBe('1234,50');
    });

    it('starts a type without a table with one empty size, and one that sells no sized product with none', () => {
        expect(priceTableDraft(NEW_PRICE_TABLE, 'el').sizes).toHaveLength(1);
        expect(priceTableDraft(NEW_PRICE_TABLE, 'el').sizes[0].guests).toBe('');
        expect(priceTableDraft({ ...table, rows: [rowFixture('QR')] }, 'el').sizes).toEqual([]);
        expect(Object.keys(priceTableDraft({ ...table, rows: [emptyRowFixture('FEED')] }, 'el').sizes[0].rows)).toEqual(['FEED']);
    });
});

describe('priceTableRequest', () => {
    it('sends an untouched table back as it was, in both languages', () => {
        const saved = table.rows
            .filter((row) => row.priceAmountMinor !== null)
            .map(({ product, guests, storageBytes, priceAmountMinor, extensionPriceAmountMinor }) => ({
                product,
                guests,
                storageBytes,
                priceAmountMinor,
                extensionPriceAmountMinor,
            }));
        for (const locale of ['el', 'en']) {
            const { version, rows } = priceTableRequest(priceTableDraft(table, locale), table);
            expect(version).toBe('v1');
            expect(rows).toHaveLength(saved.length);
            expect(rows).toEqual(expect.arrayContaining(saved));
        }
    });

    it('reads Greek and English prices as the same cents', () => {
        for (const typed of ['1.234,50', '1,234.50']) {
            const draft = setRowField(priceTableDraft(table, 'el'), { sizeId: null, product: 'QR' }, 'price', typed);
            expect(rowsOf(table, draft).find((row) => row.product === 'QR')?.priceAmountMinor).toBe(123_450);
        }
    });

    it('keeps the exact bytes of a storage nobody touched, also when the size gets other guests', () => {
        const odd = 500 * 1024 ** 2 + 7;
        const current = { ...table, rows: [rowFixture('QR', { storageBytes: odd }), rowFixture('FEED', { guests: 100, storageBytes: odd })] };
        const draft = priceTableDraft(current, 'el');
        const moved = setGuests(draft, draft.sizes[0].id, '150');
        expect(rowsOf(current, moved)).toEqual([
            expect.objectContaining({ product: 'QR', storageBytes: odd }),
            expect.objectContaining({ product: 'FEED', guests: 150, storageBytes: odd }),
        ]);
        const typed = setRowField(draft, { sizeId: null, product: 'QR' }, 'storage', '1,5');
        expect(rowsOf(current, typed)[0].storageBytes).toBe(1.5 * GB);
    });

    it('leaves out what has no price, but asks the server about a size without guests', () => {
        const draft = setRowField(priceTableDraft(NEW_PRICE_TABLE, 'el'), { sizeId: null, product: 'QR' }, 'storage', '5');
        expect(rowsOf(NEW_PRICE_TABLE, draft)).toEqual([]);
        const priced = setRowField(draft, { sizeId: draft.sizes[0].id, product: 'FEED' }, 'price', '50');
        expect(rowsOf(NEW_PRICE_TABLE, priced)).toEqual([
            { product: 'FEED', guests: null, storageBytes: null, priceAmountMinor: 5_000, extensionPriceAmountMinor: null },
        ]);
    });
});

describe('combinations', () => {
    const fill = (draft: PriceTableDraft, product: 'INVITATION' | 'QR' | 'WISHBOOK', typed: { storage: string; price: string; extension: string }) =>
        (['storage', 'price', 'extension'] as const).reduce(
            (current, field) => setRowField(current, { sizeId: null, product }, field, typed[field]),
            draft,
        );

    it('loads and saves a table without them as before, and with them empty', () => {
        expect(Object.keys(priceTableDraft(table, 'el').singles)).toEqual(['INVITATION', 'QR', 'WISHBOOK', 'QR_WISHBOOK']);
        const current = combinationTableFixture();
        const draft = priceTableDraft(current, 'el');
        expect(draft.singles.INVITATION_QR).toEqual({ storage: '', price: '', extension: '' });
        expect(isDraftChanged(draft, current, 'el')).toBe(false);
        expect(rowsOf(current, draft)).toEqual(rowsOf(table));
    });

    it('adds up the storage and both prices of the products inside', () => {
        let draft = fill(priceTableDraft(combinationTableFixture(), 'el'), 'INVITATION', { storage: '5', price: '75', extension: '20,50' });
        draft = fill(draft, 'QR', { storage: '15,5', price: '59,90', extension: '15' });
        draft = fill(draft, 'WISHBOOK', { storage: '1', price: '1.049,20', extension: '10' });
        expect(addUpCombination(draft, 'INVITATION_QR', 'el').singles.INVITATION_QR).toEqual({
            storage: '20,50',
            price: '134,90',
            extension: '35,50',
        });
        expect(addUpCombination(draft, 'INVITATION_BOOK', 'en').singles.INVITATION_BOOK).toEqual({
            storage: '6',
            price: '1124.20',
            extension: '30.50',
        });
        expect(addUpCombination(draft, 'INVITATION_QR_BOOK', 'el').singles.INVITATION_QR_BOOK).toEqual({
            storage: '21,50',
            price: '1184,10',
            extension: '45,50',
        });
    });

    it('adds nothing up while a number inside is missing or unreadable', () => {
        const draft = priceTableDraft(combinationTableFixture(), 'el');
        expect(canAddUp(draft, 'INVITATION_QR')).toBe(true);
        // The guest book has no price in this table.
        expect(canAddUp(draft, 'INVITATION_BOOK')).toBe(false);
        expect(canAddUp(draft, 'INVITATION_QR_BOOK')).toBe(false);
        expect(addUpCombination(draft, 'INVITATION_BOOK', 'el')).toBe(draft);
        for (const value of ['', 'x']) {
            for (const field of ['storage', 'price', 'extension'] as const) {
                expect(canAddUp(setRowField(draft, { sizeId: null, product: 'QR' }, field, value), 'INVITATION_QR')).toBe(false);
            }
        }
    });
});

describe('sizes', () => {
    it('go from one to four', () => {
        let draft = priceTableDraft(table, 'el');
        draft = addSize(addSize(draft));
        expect(draft.sizes).toHaveLength(4);
        expect(new Set(draft.sizes.map((size) => size.id)).size).toBe(4);
        expect(canAddSize(draft)).toBe(false);
        expect(addSize(draft)).toBe(draft);
        for (const size of draft.sizes) draft = removeSize(draft, size.id);
        expect(draft.sizes).toHaveLength(1);
    });
});

describe('priceTableDraftErrors', () => {
    it('names the fields that are not a number, and lets empty ones be', () => {
        let draft = priceTableDraft(table, 'el');
        expect(priceTableDraftErrors(draft)).toEqual([]);
        const [size] = draft.sizes;
        draft = setRowField(draft, { sizeId: null, product: 'QR' }, 'price', '49.9000');
        draft = setRowField(draft, { sizeId: size.id, product: 'ALL' }, 'storage', 'πολύ');
        draft = setGuests(draft, size.id, '0');
        expect(priceTableDraftErrors(draft)).toEqual([':QR:price', `${size.id}:guests`, `${size.id}:ALL:storage`]);
    });

    it('refuses more guests than the server takes', () => {
        const draft = priceTableDraft(table, 'el');
        expect(priceTableDraftErrors(setGuests(draft, draft.sizes[0].id, '1.000.001'))).toHaveLength(1);
        expect(priceTableDraftErrors(setGuests(draft, draft.sizes[0].id, '1.000.000'))).toEqual([]);
    });
});

describe('isDraftChanged', () => {
    it('is false after a change is taken back', () => {
        const draft = priceTableDraft(table, 'el');
        const changed = setRowField(draft, { sizeId: null, product: 'QR' }, 'price', '31');
        expect(isDraftChanged(changed, table, 'el')).toBe(true);
        expect(isDraftChanged(setRowField(changed, { sizeId: null, product: 'QR' }, 'price', '30'), table, 'el')).toBe(false);
    });
});

describe('rebasePriceTableDraft', () => {
    const fresh = priceTableFixture({
        version: 'v2',
        rows: table.rows.map((row) =>
            row.product === 'QR'
                ? { ...row, priceAmountMinor: 9_900, extensionPriceAmountMinor: 2_000 }
                : row.product === 'INVITATION'
                  ? { ...row, priceAmountMinor: 8_800 }
                  : row,
        ),
    });

    it('keeps what was typed and takes the rest from the newer table', () => {
        const typed = setRowField(priceTableDraft(table, 'el'), { sizeId: null, product: 'QR' }, 'price', '31');
        const { singles } = rebasePriceTableDraft(typed, table, fresh, 'el');
        expect(singles.QR).toEqual({ storage: '15', price: '31', extension: '20' });
        expect(singles.INVITATION?.price).toBe('88');
    });

    it('keeps a new size, a removed one and other guests, and takes in a size someone else added', () => {
        const start = priceTableDraft(table, 'el');
        let draft = removeSize(start, start.sizes[1].id);
        draft = setGuests(draft, start.sizes[0].id, '120');
        draft = addSize(draft);
        draft = setGuests(draft, draft.sizes[1].id, '400');
        const added = { ...fresh, rows: [...fresh.rows, rowFixture('FEED', { guests: 300 }), emptyRowFixture('ALL', 300)] };
        const rebased = rebasePriceTableDraft(draft, table, added, 'el');
        expect(rebased.sizes.map((size) => size.guests)).toEqual(['120', '400', '300']);
        expect(rowsOf(added, rebased).find((row) => row.product === 'FEED' && row.guests === 120)?.priceAmountMinor).toBe(5_000);
    });

    it('drops an untouched size someone else removed and keeps a touched one', () => {
        const without = { ...fresh, rows: fresh.rows.filter((row) => row.guests !== 200) };
        const start = priceTableDraft(table, 'el');
        expect(rebasePriceTableDraft(start, table, without, 'el').sizes.map((size) => size.guests)).toEqual(['100']);
        const touched = setRowField(start, { sizeId: start.sizes[1].id, product: 'FEED' }, 'price', '71');
        expect(rebasePriceTableDraft(touched, table, without, 'el').sizes.map((size) => size.guests)).toEqual(['100', '200']);
    });

    it('joins a size typed here with the same one saved elsewhere', () => {
        const first = priceTableDraft(NEW_PRICE_TABLE, 'el');
        const { id } = first.sizes[0];
        const typed = setRowField(setGuests(first, id, '100'), { sizeId: id, product: 'FEED' }, 'price', '55');
        const rebased = rebasePriceTableDraft(typed, NEW_PRICE_TABLE, table, 'el');
        expect(rebased.sizes.map((size) => size.guests)).toEqual(['100', '200']);
        expect(rebased.sizes[0].rows.FEED).toEqual({ storage: '15', price: '55', extension: '15' });
    });

    it('never goes over four sizes', () => {
        let draft = addSize(addSize(priceTableDraft(table, 'el')));
        draft = setGuests(setGuests(draft, draft.sizes[2].id, '300'), draft.sizes[3].id, '400');
        const added = { ...fresh, rows: [...fresh.rows, rowFixture('FEED', { guests: 500 })] };
        expect(rebasePriceTableDraft(draft, table, added, 'el').sizes).toHaveLength(4);
    });
});
