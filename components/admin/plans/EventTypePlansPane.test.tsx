import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EVENT_TYPES, plansOfTable, plansSectionFixture } from '@/components/admin/__fixtures__/plansSection';
import {
    NEW_PRICE_TABLE,
    noticeFixture,
    oldPlanFixture,
    priceTableFixture,
    refusalFixture,
    reviewFixture,
} from '@/components/admin/__fixtures__/priceTables';
import { AdminNavigationProvider } from '@/components/admin/AdminNavigationContext';
import { EventTypePlansPane } from '@/components/admin/plans/EventTypePlansPane';
import { ApiError } from '@/lib/api/client';
import type { PriceTableResponseDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({ ...(await importOriginal<object>()), api }));
vi.mock('@refinedev/core', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useInvalidate: () => vi.fn().mockResolvedValue(undefined),
    useCustomMutation: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), mutation: {} }),
    useUpdate: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), mutation: {} }),
    useCreate: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), mutation: {} }),
    useDelete: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), mutation: {} }),
}));

const STALE = new ApiError(409, { errorCode: 5236, details: { eventTypes: ['WEDDING'] } });

function openPane(tables: Record<string, PriceTableResponseDto> | ApiError, plans = plansOfTable(priceTableFixture())) {
    api.get.mockImplementation((path: string) => {
        const key = /\/price-tables\/(.+)$/.exec(path)?.[1];
        if (!key) return Promise.resolve([]);
        return tables instanceof ApiError ? Promise.reject(tables) : Promise.resolve(tables[key]);
    });
    render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <NextIntlClientProvider locale="en" messages={messages}>
                <AdminNavigationProvider>
                    <EventTypePlansPane eventType={EVENT_TYPES[0]} section={plansSectionFixture(plans)} />
                </AdminNavigationProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const cellsOf = (row: HTMLElement) =>
    within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent);

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
});

describe('EventTypePlansPane', () => {
    it('keeps the screen of today on a server without price tables', async () => {
        openPane(new ApiError(404, { errorCode: 2001 }), plansOfTable(NEW_PRICE_TABLE));
        expect(await screen.findByRole('columnheader', { name: 'Durations' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Edit prices' })).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(button('New plan')).toHaveClass('bg-primary');
    });

    it('says so when the prices could not be read, and still shows the plans', async () => {
        openPane(new ApiError(500, {}), plansOfTable(NEW_PRICE_TABLE));
        expect(await screen.findByRole('alert')).toBeInTheDocument();
        expect(screen.getByRole('columnheader', { name: 'Durations' })).toBeInTheDocument();
        const reads = () => api.get.mock.calls.filter(([path]) => String(path).includes('price-tables')).length;
        const before = reads();
        fireEvent.click(button('Try again'));
        await waitFor(() => expect(reads()).toBe(before + 1));
    });

    it('shows the table first, and the plans still on sale below it, before the first save', async () => {
        openPane({ WEDDING: NEW_PRICE_TABLE }, plansOfTable(NEW_PRICE_TABLE));
        expect(await screen.findAllByText('No price')).toHaveLength(6);
        expect(screen.getByRole('columnheader', { name: 'Durations' })).toBeInTheDocument();
        expect(button('Edit prices')).toHaveClass('bg-primary');
        expect(screen.queryByRole('button', { name: 'Copy to other event types' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Restore old plans' })).toBeNull();
    });

    it('lists what is on sale, read-only, with the old plans folded away', async () => {
        openPane({ WEDDING: priceTableFixture() });
        const social = (await screen.findByRole('rowheader', { name: 'Social Feed' })).closest('tr')!;
        expect(cellsOf(social).slice(0, 6)).toEqual(['100', '15 GB', '€50.00', '€15.00', 'Live', '7']);
        const [table] = screen.getAllByRole('table');
        expect(within(table).queryByRole('textbox')).toBeNull();

        expect(screen.queryByRole('rowheader', { name: /Basic/ })).toBeNull();
        fireEvent.click(button(/^Old plans/));
        const basic = screen.getByRole('rowheader', { name: /Basic/ }).closest('tr')!;
        expect(cellsOf(basic).slice(0, 5)).toEqual(['250', '20 GB', '€99.00', 'Archived', '12']);
    });

    it('opens a plan of the table read-only, with the way to its events', async () => {
        openPane({ WEDDING: priceTableFixture() });
        fireEvent.click(await screen.findByRole('button', { name: 'Details: Social Feed, up to 100 guests' }));
        const dialog = within(await screen.findByRole('dialog', { name: /Social Feed, up to 100 guests/ }));
        expect(dialog.getByText('This plan is set in the price table.')).toBeInTheDocument();
        expect(dialog.getAllByRole('term').map((term) => term.textContent)).toEqual([
            'Code',
            'Price',
            '12 more months',
            'Storage',
            'Guests',
            'Events',
        ]);
        expect(dialog.getByText('WEDDING_FEED_100')).toBeInTheDocument();
        expect(dialog.queryByRole('textbox')).toBeNull();
        expect(dialog.queryByRole('button', { name: /Delete|Save|Duplicate/ })).toBeNull();
        fireEvent.click(dialog.getByRole('button', { name: '7 events' }));
        expect(window.location.hash).toBe('#events');
    });

    it('lets an old plan made by hand be duplicated, and a former size only be read', async () => {
        const table = priceTableFixture({
            oldPlans: [oldPlanFixture('BASIC'), oldPlanFixture('WEDDING_FEED_50', { product: 'FEED', guests: 50 })],
        });
        openPane({ WEDDING: table }, plansOfTable(table));
        fireEvent.click(await screen.findByRole('button', { name: /^Old plans/ }));
        expect(button('Edit: Basic')).toBeInTheDocument();
        expect(button('Details: Social Feed, up to 50 guests')).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: /^Duplicate/ })).toHaveLength(1);
    });

    it('names what goes off sale before the old plans come back', async () => {
        api.post.mockResolvedValue(priceTableFixture({ status: 'OFF_SALE', canRestore: false }));
        openPane({ WEDDING: priceTableFixture() });
        fireEvent.click(await screen.findByRole('button', { name: 'Restore old plans' }));
        const dialog = within(await screen.findByRole('dialog'));
        expect(dialog.getByText('The new plans go off sale and the old ones return. Paid events do not change.')).toBeInTheDocument();
        const names = dialog.getAllByRole('listitem').map((item) => item.textContent);
        expect(names).toContain('All four together, up to 200 guests');
        expect(names).not.toContain('Digital guest book');
        fireEvent.click(dialog.getByRole('button', { name: 'Restore old plans' }));
        await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/admin/price-tables/WEDDING/restore-old-plans', { version: 'v1' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('confirms again, on the newer table, when the prices changed before a restore', async () => {
        const tables = { WEDDING: priceTableFixture() };
        api.post.mockRejectedValueOnce(STALE).mockResolvedValueOnce(priceTableFixture({ status: 'OFF_SALE', canRestore: false }));
        openPane(tables);
        fireEvent.click(await screen.findByRole('button', { name: 'Restore old plans' }));
        const dialog = within(await screen.findByRole('dialog'));
        tables.WEDDING = priceTableFixture({ version: 'v2', rows: priceTableFixture().rows.filter(({ product }) => product === 'QR') });
        fireEvent.click(dialog.getByRole('button', { name: 'Restore old plans' }));
        expect(await dialog.findByText('The prices changed since you opened them. Check them again.')).toBeInTheDocument();
        await waitFor(() => expect(dialog.queryByText('Digital invitation')).toBeNull());
        fireEvent.click(dialog.getByRole('button', { name: 'Restore old plans' }));
        await waitFor(() => expect(api.post).toHaveBeenLastCalledWith('/api/admin/price-tables/WEDDING/restore-old-plans', { version: 'v2' }));
    });

    it('says why the old plans cannot come back, by their names', async () => {
        api.post.mockRejectedValue(
            new ApiError(409, {
                errorCode: 5235,
                details: { refusals: [refusalFixture('OLD_PLAN_NOT_SELLABLE', { planCode: 'PRO', problems: [] })] },
            }),
        );
        openPane({ WEDDING: priceTableFixture() });
        fireEvent.click(await screen.findByRole('button', { name: 'Restore old plans' }));
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Restore old plans' }));
        expect(await screen.findByText("Pro can't go back on sale.")).toBeInTheDocument();
    });

    it('shows codes and add-ons left on old plans, one list each', async () => {
        const code = { id: 'c1', code: 'MARIA10', name: null, collaboratorId: null, planCodes: ['BASIC', 'PLUS'] };
        openPane({
            WEDDING: priceTableFixture({
                discountCodes: [code, { ...code, id: 'c2', code: 'ANNA' }],
                addons: [{ ...code, id: 'a1', code: 'EXTRA' }],
            }),
        });
        expect(await screen.findByText('2 discount codes work only on old plans.')).toBeInTheDocument();
        expect(screen.getByText('1 add-on works only on old plans.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'MARIA10' })).toBeNull();
        fireEvent.click(screen.getAllByRole('button', { name: 'Show' })[0]);
        expect(button('MARIA10')).toBeInTheDocument();
        expect(screen.getAllByText('BASIC, PLUS')[0]).toBeVisible();
    });

    describe('copy', () => {
        const baptism = { ...NEW_PRICE_TABLE, eventType: 'BAPTISM', version: 'b1' };
        const reunion = { ...NEW_PRICE_TABLE, eventType: 'REUNION', version: 'r1' };
        const tables = { WEDDING: priceTableFixture(), BAPTISM: baptism, REUNION: reunion };

        async function reviewBoth() {
            openPane(tables);
            fireEvent.click(await screen.findByRole('button', { name: 'Copy to other event types' }));
            expect(screen.queryByRole('checkbox', { name: 'Wedding' })).toBeNull();
            expect(button('Review')).toBeDisabled();
            fireEvent.click(screen.getByRole('checkbox', { name: 'Baptism' }));
            fireEvent.click(screen.getByRole('checkbox', { name: /Reunion/ }));
            fireEvent.click(button('Review'));
        }

        it('reviews each type with its own version and saves them together', async () => {
            api.post.mockImplementation((path: string) =>
                Promise.resolve(
                    path.endsWith('/review')
                        ? [
                              reviewFixture({ eventType: 'BAPTISM', version: 'b1', notices: [noticeFixture('NO_PRICE', { product: 'QR' })] }),
                              reviewFixture({ eventType: 'REUNION', version: 'r1' }),
                          ]
                        : [baptism, reunion],
                ),
            );
            await reviewBoth();
            expect(await screen.findByRole('region', { name: 'Baptism' })).toHaveTextContent('QR Photo Upload has no price.');
            expect(screen.getByRole('region', { name: 'Reunion' })).toBeInTheDocument();
            fireEvent.click(button('Put on sale'));
            expect(await screen.findByText('The new prices are on sale.')).toBeInTheDocument();
            const request = {
                version: 'v1',
                targets: [
                    { eventType: 'BAPTISM', version: 'b1' },
                    { eventType: 'REUNION', version: 'r1' },
                ],
            };
            expect(api.post.mock.calls).toEqual([
                ['/api/admin/price-tables/WEDDING/copy/review', request],
                ['/api/admin/price-tables/WEDDING/copy', request],
            ]);
        });

        it('saves none while one type is refused', async () => {
            api.post.mockResolvedValue([
                reviewFixture({ eventType: 'BAPTISM' }),
                reviewFixture({ eventType: 'REUNION', refusals: [refusalFixture('NO_PRICES')] }),
            ]);
            await reviewBoth();
            expect(await screen.findByRole('button', { name: 'Put on sale' })).toBeDisabled();
        });

        it('says which type stopped a save that was refused after the review', async () => {
            api.post.mockImplementation((path: string) =>
                path.endsWith('/review')
                    ? Promise.resolve([reviewFixture({ eventType: 'BAPTISM' }), reviewFixture({ eventType: 'REUNION' })])
                    : Promise.reject(
                          new ApiError(409, {
                              errorCode: 5235,
                              details: {
                                  refusals: ['BAPTISM', 'REUNION'].map((eventType) =>
                                      refusalFixture('STORAGE_MISSING', { eventType, product: 'QR' }),
                                  ),
                              },
                          }),
                      ),
            );
            await reviewBoth();
            fireEvent.click(await screen.findByRole('button', { name: 'Put on sale' }));
            expect(await screen.findByText('Baptism: Add storage for QR Photo Upload.')).toBeInTheDocument();
            expect(screen.getByText('Reunion: Add storage for QR Photo Upload.')).toBeInTheDocument();
            expect(button('Put on sale')).toBeDisabled();
        });

        it('goes back to the picked types when a table changed meanwhile', async () => {
            api.post.mockRejectedValue(STALE);
            await reviewBoth();
            expect(await screen.findByText('The prices changed since you opened them. Check them again.')).toBeInTheDocument();
            expect(screen.getByRole('checkbox', { name: 'Baptism' })).toBeChecked();
        });
    });
});
