import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    combinationTableFixture,
    GB,
    NEW_PRICE_TABLE,
    noticeFixture,
    priceTableFixture,
    refusalFixture,
    reviewFixture,
} from '@/components/admin/__fixtures__/priceTables';
import { PriceTableDrawer } from '@/components/admin/priceTable/PriceTableDrawer';
import { ApiError } from '@/lib/api/client';
import type { PriceTableResponseDto } from '@/lib/api/types';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({ ...(await importOriginal<object>()), api }));
vi.mock('@refinedev/core', () => ({ useInvalidate: () => vi.fn().mockResolvedValue(undefined) }));

const onSaved = vi.fn();
const onClose = vi.fn();

function openDrawer(table: PriceTableResponseDto = priceTableFixture(), locale: 'en' | 'el' = 'en') {
    render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <NextIntlClientProvider locale={locale} messages={locale === 'en' ? en : el}>
                <PriceTableDrawer
                    open
                    table={table}
                    eventTypeName="Wedding"
                    onCloseAction={onClose}
                    onClosedAction={vi.fn()}
                    onSavedAction={onSaved}
                />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

const button = (name: string) => screen.getByRole('button', { name });
const productFields = (name: string, index = 0) => within(screen.getAllByRole('group', { name })[index]);
const price = (product: string, index = 0) => productFields(product, index).getByLabelText<HTMLInputElement>('Price (EUR)');
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } });
const review = () => fireEvent.submit(button('Review').closest('form') ?? document.getElementById('price-table-form')!);
const reviewedRow = (product: string) => api.post.mock.lastCall![1].rows.find((row: { product: string }) => row.product === product);

beforeEach(() => {
    vi.clearAllMocks();
    api.post.mockResolvedValue(reviewFixture());
});
afterEach(cleanup);

describe('PriceTableDrawer', () => {
    it('reviews what was typed and puts exactly that on sale', async () => {
        const saved = priceTableFixture({ version: 'v2' });
        api.put.mockResolvedValue(saved);
        openDrawer();
        expect(button('Review')).toBeDisabled();
        expect(screen.getByText('No changes yet.')).toBeInTheDocument();

        type(price('QR Photo Upload'), '1.234,50');
        review();
        const putOnSale = await screen.findByRole('button', { name: 'Put on sale' });
        expect(api.post).toHaveBeenCalledWith('/api/admin/price-tables/WEDDING/review', expect.objectContaining({ version: 'v1' }));
        expect(reviewedRow('QR')).toEqual({
            product: 'QR',
            guests: null,
            storageBytes: 15 * GB,
            priceAmountMinor: 123_450,
            extensionPriceAmountMinor: 1_500,
        });
        expect(api.put).not.toHaveBeenCalled();

        fireEvent.click(putOnSale);
        await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved));
        expect(api.put).toHaveBeenCalledWith('/api/admin/price-tables/WEDDING', api.post.mock.lastCall![1]);
    });

    it('stops at a price it cannot read, and says how to type one', () => {
        openDrawer();
        type(price('QR Photo Upload'), '49.9000');
        expect(screen.queryByText('Type a price like 49.90.')).toBeNull();
        review();
        expect(screen.getByText('Type a price like 49.90.')).toBeInTheDocument();
        expect(price('QR Photo Upload')).toHaveFocus();
        expect(api.post).not.toHaveBeenCalled();
    });

    it('shows the Greek way to a Greek reader', () => {
        openDrawer(priceTableFixture(), 'el');
        const field = productFields('QR + ευχολόγιο').getByLabelText<HTMLInputElement>('Τιμή (EUR)');
        expect(field.value).toBe('44,90');
        type(field, 'x');
        fireEvent.blur(field);
        expect(screen.getByText('Γράψτε την τιμή όπως 49,90.')).toBeInTheDocument();
    });

    it('adds up to four sizes for Social Feed and all four together, and removes them down to one', () => {
        openDrawer();
        expect(screen.getAllByRole('textbox', { name: 'Guests' })).toHaveLength(2);
        fireEvent.click(button('Add size'));
        fireEvent.click(button('Add size'));
        expect(screen.getAllByRole('textbox', { name: 'Guests' })).toHaveLength(4);
        expect(screen.getAllByRole('group', { name: 'Social Feed' })).toHaveLength(4);
        expect(screen.getAllByRole('group', { name: 'All four together' })).toHaveLength(4);
        expect(screen.queryByRole('button', { name: 'Add size' })).toBeNull();
        for (let left = 4; left > 1; left--) fireEvent.click(screen.getAllByRole('button', { name: /^Remove/ })[0]);
        expect(screen.getAllByRole('textbox', { name: 'Guests' })).toHaveLength(1);
        expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
    });

    it('sends a type without a table its first sizes and prices', async () => {
        openDrawer(NEW_PRICE_TABLE);
        type(screen.getByRole('textbox', { name: 'Guests' }), '1.000');
        type(price('Social Feed'), '50');
        type(productFields('Social Feed').getByLabelText('Storage (GB)'), '1,5');
        review();
        await screen.findByRole('button', { name: 'Put on sale' });
        expect(reviewedRow('FEED')).toMatchObject({ guests: 1_000, priceAmountMinor: 5_000, storageBytes: 1.5 * GB });
    });

    it('fills a combination from its products, and sends it', async () => {
        openDrawer(combinationTableFixture());
        expect(button('Add up the prices: Invitation + guest book')).toBeDisabled();
        expect(button('Add up the prices: Invitation + QR + guest book')).toBeDisabled();
        fireEvent.click(button('Add up the prices: Invitation + QR'));
        expect(price('Invitation + QR').value).toBe('60');
        review();
        await screen.findByRole('button', { name: 'Put on sale' });
        expect(reviewedRow('INVITATION_QR')).toEqual({
            product: 'INVITATION_QR',
            guests: null,
            storageBytes: 20 * GB,
            priceAmountMinor: 6_000,
            extensionPriceAmountMinor: 3_000,
        });
        expect(reviewedRow('INVITATION_BOOK')).toBeUndefined();
    });

    it('offers to add up only on a combination', () => {
        openDrawer();
        expect(screen.queryByRole('button', { name: /Add up the prices/ })).toBeNull();
    });

    it('cannot be saved while the review refuses it, and keeps what was typed on the way back', async () => {
        api.post.mockResolvedValue(
            reviewFixture({ refusals: [refusalFixture('NO_PRICES')], notices: [noticeFixture('NO_PRICE', { product: 'WISHBOOK' })] }),
        );
        openDrawer();
        type(price('QR Photo Upload'), '31');
        review();
        expect(await screen.findByText('Add at least one price.')).toBeInTheDocument();
        expect(screen.getByText('Digital guest book has no price.')).toBeInTheDocument();
        expect(button('Put on sale')).toBeDisabled();
        fireEvent.click(button('Back'));
        expect(price('QR Photo Upload').value).toBe('31');
    });

    it('shows a refusal that comes only with the save', async () => {
        api.put.mockRejectedValue(
            new ApiError(409, { errorCode: 5235, details: { refusals: [refusalFixture('STORAGE_MISSING', { product: 'QR' })] } }),
        );
        openDrawer();
        type(price('QR Photo Upload'), '31');
        review();
        fireEvent.click(await screen.findByRole('button', { name: 'Put on sale' }));
        expect(await screen.findByText('Add storage for QR Photo Upload.')).toBeInTheDocument();
        expect(button('Put on sale')).toBeDisabled();
        expect(onSaved).not.toHaveBeenCalled();
    });

    it('reads a changed table again, keeps what was typed and asks for a new review', async () => {
        const table = priceTableFixture();
        const latest = {
            ...table,
            version: 'v2',
            rows: table.rows.map((row) => (row.product === 'INVITATION' ? { ...row, priceAmountMinor: 8_800 } : row)),
        };
        api.put.mockRejectedValueOnce(new ApiError(409, { errorCode: 5236, details: { eventTypes: ['WEDDING'] } }));
        api.get.mockResolvedValue(latest);
        openDrawer(table);
        type(price('QR Photo Upload'), '31');
        review();
        fireEvent.click(await screen.findByRole('button', { name: 'Put on sale' }));

        expect(await screen.findByText('The prices changed since you opened them. Check them again.')).toBeInTheDocument();
        await waitFor(() => expect(price('QR Photo Upload').value).toBe('31'));
        expect(price('Digital invitation').value).toBe('88');

        review();
        await screen.findByRole('button', { name: 'Put on sale' });
        expect(api.post.mock.lastCall![1]).toMatchObject({ version: 'v2' });
        expect(reviewedRow('INVITATION').priceAmountMinor).toBe(8_800);
        expect(reviewedRow('QR').priceAmountMinor).toBe(3_100);
    });

    it('lets a save that did not get through be tried again', async () => {
        api.put.mockRejectedValueOnce(new ApiError(500, {})).mockResolvedValueOnce(priceTableFixture());
        openDrawer();
        type(price('QR Photo Upload'), '31');
        review();
        fireEvent.click(await screen.findByRole('button', { name: 'Put on sale' }));
        await screen.findByRole('alert');
        fireEvent.click(button('Put on sale'));
        await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    });

    it('takes a product, and one of a size, off sale when its price is cleared', async () => {
        openDrawer();
        type(price('QR Photo Upload'), '');
        type(price('All four together'), ' ');
        review();
        await screen.findByRole('button', { name: 'Put on sale' });
        expect(reviewedRow('QR')).toBeUndefined();
        expect(reviewedRow('ALL')).toMatchObject({ guests: 100, priceAmountMinor: null });
        expect(reviewedRow('FEED')).toMatchObject({ guests: 100, priceAmountMinor: 5_000 });
    });

    it('offers only what the event type can sell', () => {
        const table = priceTableFixture();
        openDrawer({ ...table, rows: table.rows.filter(({ product }) => product === 'QR' || product === 'FEED') });
        expect(screen.queryByRole('group', { name: 'Digital invitation' })).toBeNull();
        expect(screen.queryByRole('group', { name: 'All four together' })).toBeNull();
        expect(screen.getAllByRole('group', { name: 'Social Feed' })).toHaveLength(2);
    });

    it('lets a table that was taken off sale go back as it is', async () => {
        openDrawer(priceTableFixture({ status: 'OFF_SALE', canRestore: false }));
        expect(button('Review')).toBeEnabled();
        review();
        await screen.findByRole('button', { name: 'Put on sale' });
        expect(reviewedRow('QR')).toMatchObject({ priceAmountMinor: 3_000 });
    });

    it('cannot be put on sale twice, also while the drawer slides away', async () => {
        api.put.mockResolvedValue(priceTableFixture({ version: 'v2' }));
        openDrawer();
        type(price('QR Photo Upload'), '31');
        review();
        const putOnSale = await screen.findByRole('button', { name: 'Put on sale' });
        fireEvent.click(putOnSale);
        fireEvent.click(putOnSale);
        await waitFor(() => expect(onSaved).toHaveBeenCalled());
        expect(button('Put on sale')).toBeDisabled();
        fireEvent.click(button('Put on sale'));
        expect(api.put).toHaveBeenCalledTimes(1);
    });

    it('takes the reader to the top of each step, and to why a request failed', async () => {
        api.post.mockRejectedValueOnce(new ApiError(500, {}));
        openDrawer();
        type(price('QR Photo Upload'), '31');
        review();
        const alert = await screen.findByRole('alert');
        expect(screen.getByRole('group', { name: 'Edit prices' })).toHaveFocus();
        expect(screen.getByRole('group', { name: 'Edit prices' })).toContainElement(alert);
        expect(price('QR Photo Upload').value).toBe('31');

        review();
        await screen.findByRole('button', { name: 'Put on sale' });
        expect(screen.getByRole('group', { name: 'Review' })).toHaveFocus();
        fireEvent.click(button('Back'));
        expect(screen.getByRole('group', { name: 'Edit prices' })).toHaveFocus();
    });

    it('asks before closing throws away what was typed', async () => {
        openDrawer();
        type(price('QR Photo Upload'), '31');
        fireEvent.keyDown(price('QR Photo Upload'), { key: 'Escape' });
        expect(await screen.findByText('Discard changes?')).toBeInTheDocument();
        expect(onClose).not.toHaveBeenCalled();
        fireEvent.click(screen.getByText('Keep editing'));
        await waitFor(() => expect(screen.queryByText('Discard changes?')).toBeNull());
        expect(price('QR Photo Upload').value).toBe('31');

        fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' }).at(-1)!);
        fireEvent.click(await screen.findByRole('button', { name: 'Discard changes' }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('closes at once when nothing was typed', () => {
        openDrawer();
        fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' }).at(-1)!);
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(screen.queryByText('Discard changes?')).toBeNull();
    });
});
