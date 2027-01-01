import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { moduleChoicesFixture, moduleRowsFixture, VENDORS_CONFIG } from '@/components/admin/__fixtures__/moduleChoices';
import { EVENT_TYPES } from '@/components/admin/__fixtures__/plansSection';
import {
    NEW_PRICE_TABLE,
    PRICE_SETTINGS,
    priceTableFixture,
    refusalFixture,
    reviewFixture,
    WEDDING_PRICES,
} from '@/components/admin/__fixtures__/priceTables';
import { EventTypesSection } from '@/components/admin/eventTypes/EventTypesSection';
import { ApiError } from '@/lib/api/client';
import type { PriceTableResponseDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({ ...(await importOriginal<object>()), api }));
vi.mock('@refinedev/core', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    useInvalidate: () => vi.fn().mockResolvedValue(undefined),
}));

// A label that isn't in the message files fails the test instead of showing its key.
const onMissingText = (error: Error) => {
    throw error;
};

const STALE = new ApiError(409, { errorCode: 5236, details: { eventTypes: ['WEDDING'] } });
const TABLES: Record<string, PriceTableResponseDto> = {
    WEDDING: priceTableFixture(),
    BAPTISM: { ...NEW_PRICE_TABLE, eventType: 'BAPTISM', oldPlans: [] },
    REUNION: { ...NEW_PRICE_TABLE, eventType: 'REUNION' },
};

function openPage(hash = '', tables = TABLES) {
    window.history.replaceState(null, '', `/admin${hash}`);
    api.get.mockImplementation((path: string) => {
        const key = /\/price-tables\/(.+)$/.exec(path)?.[1];
        if (key) return Promise.resolve(tables[key]);
        if (path.endsWith('/modules/choices')) return Promise.resolve(moduleChoicesFixture());
        if (path.endsWith('/modules')) return Promise.resolve(moduleRowsFixture());
        if (path.endsWith('/price-settings')) return Promise.resolve(PRICE_SETTINGS);
        if (path.includes('event-types')) return Promise.resolve(EVENT_TYPES);
        return Promise.resolve({ media: null });
    });
    render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <NextIntlClientProvider locale="en" messages={messages} onError={onMissingText}>
                <EventTypesSection />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const rowOf = async (name: string) => (await screen.findByRole('rowheader', { name: new RegExp(`^${name}`) })).closest('tr')!;

// jsdom has no layout, so nothing to scroll.
const scrollIntoView = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = scrollIntoView;
    api.post.mockResolvedValue(reviewFixture());
});
afterEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
});

describe('the list', () => {
    it('opens an event type at the top of its page, however far down the list it was', async () => {
        openPage();
        fireEvent.click(within(await rowOf('Wedding')).getByRole('button', { name: 'Wedding' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Wedding' })).toBeInTheDocument();
        expect(scrollIntoView).toHaveBeenCalledOnce();
        fireEvent.click(button('Event types'));
        await rowOf('Wedding');
        expect(scrollIntoView).toHaveBeenCalledTimes(2);
    });

    it("shows each event type's prices, or why it has none", async () => {
        openPage();
        const wedding = await rowOf('Wedding');
        await within(wedding).findByText('€69.99');
        expect(
            within(wedding)
                .getAllByRole('cell')
                .slice(0, 5)
                .map((cell) => cell.textContent),
        ).toEqual(['€69.99', '€29.99100 GB', '€19.99', 'from €59.99100–500 guests', 'from €109.99saves €19.99']);
        expect(await rowOf('Baptism')).toHaveTextContent('Not on sale');
        expect(await rowOf('Reunion')).toHaveTextContent('Hidden');
    });

    it('opens an event type at its own address, and comes back', async () => {
        openPage();
        fireEvent.click(await screen.findByRole('button', { name: 'Wedding' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Wedding' })).toBeInTheDocument();
        expect(window.location.hash).toBe('#event-types/WEDDING/prices');
        fireEvent.click(button('Event types'));
        expect(await screen.findByRole('heading', { level: 1, name: 'Event types' })).toBeInTheDocument();
    });

    it('brings the old plans back from the row that has them', async () => {
        api.post.mockResolvedValue(priceTableFixture({ status: 'OFF_SALE', canRestore: false }));
        openPage();
        fireEvent.click(await screen.findByRole('button', { name: 'Restore old plans: Wedding' }));
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Restore old plans' }));
        await waitFor(() => expect(api.post).toHaveBeenCalledWith('/api/admin/price-tables/WEDDING/restore-old-plans', { version: 'v1' }));
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Restore old plans: Wedding' })).toBeNull());
    });

    it('says so when something could not be read, and tries again', async () => {
        openPage();
        api.get.mockRejectedValue(new ApiError(500, {}));
        fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
        expect(await screen.findByRole('alert')).toBeInTheDocument();
    });
});

describe('the shared numbers', () => {
    const settingsReview = { ranges: [{ field: 'TWO_PRODUCTS', min: 0, max: 34, refusedBy: [] }], types: [reviewFixture()] };

    it('shows what a new discount does before it is saved', async () => {
        api.post.mockResolvedValue(settingsReview);
        api.put.mockResolvedValue({ ...PRICE_SETTINGS, version: 2 });
        openPage();
        fireEvent.click(await screen.findByRole('button', { name: 'Edit Discounts' }));
        const dialog = within(await screen.findByRole('dialog', { name: 'Discounts' }));
        expect(await dialog.findByText('Works up to 34%.')).toBeInTheDocument();
        expect(dialog.getByRole('button', { name: 'Put on sale' })).toBeDisabled();

        fireEvent.change(dialog.getByRole('textbox', { name: 'Any 2 products' }), { target: { value: '12' } });
        await waitFor(() => expect(dialog.getByRole('button', { name: 'Put on sale' })).toBeEnabled());
        expect(dialog.getByRole('rowheader', { name: 'Wedding' })).toBeInTheDocument();
        fireEvent.click(dialog.getByRole('button', { name: 'Put on sale' }));
        await waitFor(() =>
            expect(api.put).toHaveBeenCalledWith('/api/admin/price-settings', { version: 1, prices: { ...PRICE_SETTINGS.prices, twoPercent: 12 } }),
        );
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('names the event type that stops one', async () => {
        api.post.mockResolvedValue({
            ranges: [{ field: 'TWO_PRODUCTS', min: 0, max: 34, refusedBy: ['WEDDING'] }],
            types: [reviewFixture({ refusals: [refusalFixture('MUST_COST_MORE', { product: 'INVITATION_QR', otherProduct: 'INVITATION' })] })],
        });
        openPage();
        fireEvent.click(await screen.findByRole('button', { name: 'Edit Discounts' }));
        const dialog = within(await screen.findByRole('dialog', { name: 'Discounts' }));
        fireEvent.change(dialog.getByRole('textbox', { name: 'Any 2 products' }), { target: { value: '50' } });
        expect(await dialog.findByText('At most 34%, because of Wedding.')).toBeInTheDocument();
        expect(dialog.getByRole('button', { name: 'Put on sale' })).toBeDisabled();
    });
});

describe('the Prices tab', () => {
    const PRICES = '#event-types/WEDDING/prices';

    it('shows the prices, the packages and every number of guests', async () => {
        openPage(PRICES);
        expect(await screen.findByRole('tab', { name: /^Prices/, selected: true })).toBeInTheDocument();
        await waitFor(() => expect(field('Invitation').value).toBe('69.99'));
        const packages = await screen.findAllByRole('listitem');
        expect(packages).toHaveLength(4);
        expect(packages[0]).toHaveTextContent('Invitation + QR€89.99€69.99 + €29.99 = €99.98, −10%saves €9.99');
        expect(await rowOf('500')).toHaveTextContent('500€79.99€149.98€126.99');
        expect(screen.getByText('Works from €14.99 to €42.99.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Put on sale' })).toBeNull();
    });

    it('saves what was typed once the server has said what it does', async () => {
        const dearer = reviewFixture({
            lines: reviewFixture().lines.map((line) => (line.product === 'QR' ? { ...line, priceAmountMinor: 3_499 } : line)),
        });
        api.post.mockImplementation((_path: string, body: { prices: typeof WEDDING_PRICES }) =>
            Promise.resolve(body.prices.qrAmountMinor === 3_499 ? dearer : reviewFixture()),
        );
        const saved = priceTableFixture({ version: 'v2', prices: { ...WEDDING_PRICES, qrAmountMinor: 3_499 } });
        api.put.mockResolvedValue(saved);
        openPage(PRICES);
        await waitFor(() => expect(field('QR Photo Upload').value).toBe('29.99'));
        type('QR Photo Upload', '34.99');
        expect(button('Put on sale')).toBeDisabled();
        expect(await screen.findByText('1 price will change')).toBeInTheDocument();
        await waitFor(() => expect(button('Put on sale')).toBeEnabled());
        fireEvent.click(button('Put on sale'));
        await waitFor(() =>
            expect(api.put).toHaveBeenCalledWith('/api/admin/price-tables/WEDDING', {
                version: 'v1',
                prices: { ...WEDDING_PRICES, qrAmountMinor: 3_499 },
            }),
        );
        expect(await screen.findByText('The new prices are on sale.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Put on sale' })).toBeNull();
    });

    it('puts a clash under the price just typed', async () => {
        openPage(PRICES);
        await waitFor(() => expect(field('QR Photo Upload').value).toBe('29.99'));
        api.post.mockResolvedValue(
            reviewFixture({ refusals: [refusalFixture('MUST_COST_MORE', { product: 'INVITATION_QR', otherProduct: 'INVITATION' })] }),
        );
        type('QR Photo Upload', '5');
        expect(await screen.findByText('At least €14.99. Invitation + QR must cost at least 5€ more than Invitation.')).toBeInTheDocument();
        expect(field('QR Photo Upload')).toBeInvalid();
        expect(button('Put on sale')).toBeDisabled();
    });

    it('asks nothing about a price it cannot read', async () => {
        openPage(PRICES);
        await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
        type('Invitation', 'abc');
        expect(await screen.findByText('Type a price like 29.90.')).toBeInTheDocument();
        await new Promise((resolve) => setTimeout(resolve, 400));
        expect(api.post).toHaveBeenCalledTimes(1);
    });

    it('keeps what was typed when somebody else saved first', async () => {
        const tables = { ...TABLES };
        openPage(PRICES, tables);
        await waitFor(() => expect(field('QR Photo Upload').value).toBe('29.99'));
        type('QR Photo Upload', '34.99');
        await waitFor(() => expect(button('Put on sale')).toBeEnabled());
        tables.WEDDING = priceTableFixture({ version: 'v2', prices: { ...WEDDING_PRICES, invitationAmountMinor: 7_999 } });
        api.put.mockRejectedValue(STALE);
        fireEvent.click(button('Put on sale'));
        expect(await screen.findByText('The prices changed since you opened them. Check them again.')).toBeInTheDocument();
        await waitFor(() => expect(field('Invitation').value).toBe('79.99'));
        expect(field('QR Photo Upload').value).toBe('34.99');
    });

    it('asks before what was typed is lost', async () => {
        openPage(PRICES);
        await waitFor(() => expect(field('Invitation').value).toBe('69.99'));
        type('Invitation', '79.99');
        fireEvent.click(button('Event types'));
        const dialog = within(await screen.findByRole('dialog'));
        expect(dialog.getByText('Leave without saving?')).toBeInTheDocument();
        fireEvent.click(dialog.getByRole('button', { name: 'Stay' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(field('Invitation').value).toBe('79.99');
        fireEvent.click(button('Event types'));
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Leave' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Event types' })).toBeInTheDocument();
    });

    it("starts a new event type from another one's prices", async () => {
        openPage('#event-types/BAPTISM/prices');
        const start = await screen.findByRole('combobox', { name: 'Start from another event type' });
        await within(start).findByRole('option', { name: 'Wedding' });
        expect(within(start).queryByRole('option', { name: 'Reunion' })).toBeNull();
        fireEvent.change(start, { target: { value: 'WEDDING' } });
        expect(field('Invitation').value).toBe('69.99');
        expect(await screen.findByText('16 prices will go on sale')).toBeInTheDocument();
        await waitFor(() => expect(button('Put on sale')).toBeEnabled());
    });
});

describe('the Modules tab', () => {
    const MODULES = '#event-types/WEDDING/modules';
    const product = async (name: string) => within(await screen.findByRole('region', { name }));

    it('says what is always there, and what each switch is about', async () => {
        openPage(MODULES);
        const invitation = await product('Invitation');
        expect(invitation.getByText('Cover, Invitation text, Date, Schedule, RSVP, Photo, Blank section, QR cards')).toBeInTheDocument();
        expect(invitation.getByRole('switch', { name: 'Dress code' })).toBeChecked();
        expect(invitation.getByRole('switch', { name: 'FAQ' })).not.toBeChecked();
        expect(invitation.getByText('What to wear, with colours.')).toBeInTheDocument();
        const feed = await product('Social Feed');
        expect(feed.getByText('Posts, Gallery, Wishbook, Schedule, QR cards')).toBeInTheDocument();
        expect(feed.getByRole('switch', { name: 'Quiz & Polls' })).not.toBeChecked();
        expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    });

    it('saves every list together, and says what changes first', async () => {
        const wanted = moduleChoicesFixture();
        api.put.mockResolvedValue(moduleChoicesFixture({ socialFeed: { ...wanted.socialFeed, on: ['rsvp'], off: [] } }));
        openPage(MODULES);
        const feed = await product('Social Feed');
        fireEvent.click(feed.getByRole('switch', { name: 'Quiz & Polls' }));
        fireEvent.click(feed.getByRole('switch', { name: 'Playlist' }));
        fireEvent.click(feed.getByRole('switch', { name: 'Gift account' }));
        expect(screen.getByRole('status')).toHaveTextContent('On: Quiz & Polls. Off: Playlist, Gift account (Social Feed).');
        fireEvent.click(button('Save'));
        await waitFor(() =>
            expect(api.put).toHaveBeenCalledWith('/api/admin/event-types/WEDDING/modules/choices', {
                invitation: wanted.invitation.on,
                socialFeed: [...wanted.socialFeed.on.filter((key) => key !== 'playlist' && key !== 'wishlist'), 'quiz_polls'],
                sections: wanted.sections.on,
            }),
        );
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Save' })).toBeNull());
    });

    it('saves only what was flipped, on top of what another admin saved since', async () => {
        const before = moduleChoicesFixture();
        const { on, off } = before.socialFeed;
        const since = moduleChoicesFixture({
            socialFeed: { ...before.socialFeed, on: on.filter((key) => key !== 'playlist'), off: [...off, 'playlist'] },
        });
        api.put.mockResolvedValue(since);
        openPage(MODULES);
        const feed = await product('Social Feed');
        fireEvent.click(feed.getByRole('switch', { name: 'Stories' }));
        api.get.mockResolvedValue(since);
        fireEvent.click(button('Save'));
        await waitFor(() => expect(api.put).toHaveBeenCalledOnce());
        expect(api.put.mock.calls[0][1].socialFeed).toEqual(on.filter((key) => key !== 'playlist' && key !== 'stories'));
        await waitFor(() => expect(feed.getByRole('switch', { name: 'Playlist' })).not.toBeChecked());
    });

    it('keeps the switches as they were flipped when the save fails', async () => {
        api.put.mockRejectedValue(new ApiError(500, {}));
        openPage(MODULES);
        const playlist = (await product('Social Feed')).getByRole('switch', { name: 'Playlist' });
        fireEvent.click(playlist);
        fireEvent.click(button('Save'));
        expect(await screen.findByRole('alert')).toBeInTheDocument();
        expect(playlist).not.toBeChecked();
        fireEvent.click(button('Cancel'));
        expect(playlist).toBeChecked();
    });

    it('asks before a flipped switch is lost', async () => {
        openPage(MODULES);
        fireEvent.click((await product('Invitation')).getByRole('switch', { name: 'FAQ' }));
        fireEvent.click(screen.getByRole('tab', { name: /^Prices/ }));
        fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Leave' }));
        expect(await screen.findByRole('tab', { name: /^Prices/, selected: true })).toBeInTheDocument();
    });

    it('renames modules, each with a request of its own, and stays on the one that was refused', async () => {
        api.patch.mockResolvedValueOnce({}).mockRejectedValueOnce(new ApiError(400, { errorCode: 3057, details: { field: 'name', locale: 'el' } }));
        openPage(MODULES);
        fireEvent.click(await screen.findByRole('button', { name: 'Rename modules' }));
        const dialog = within(await screen.findByRole('dialog', { name: 'Module names' }));
        const input = (name: string) => dialog.getByRole<HTMLInputElement>('textbox', { name });
        await dialog.findByRole('group', { name: 'Playlist' });
        const write = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
        write('Posts, Name, Greek', 'Λεύκωμα');
        fireEvent.click(dialog.getByRole('button', { name: 'Save' }));
        expect(await dialog.findByText('Fill in both English and Greek.')).toBeInTheDocument();
        expect(input('Posts, Name, English')).toBeInvalid();
        expect(api.patch).not.toHaveBeenCalled();

        write('Posts, Name, English', 'Album');
        write('Playlist, Name, Greek', 'Τραγούδια');
        write('Playlist, Name, English', 'Songs');
        fireEvent.click(dialog.getByRole('button', { name: 'Save' }));
        expect(await dialog.findByText('Too long. Shorten it and try again.')).toBeInTheDocument();
        expect(input('Playlist, Name, Greek')).toBeInvalid();
        expect(api.patch.mock.calls.map(([path]) => path)).toEqual([
            '/api/admin/event-types/WEDDING/modules/posts',
            '/api/admin/event-types/WEDDING/modules/playlist',
        ]);
        expect(api.patch.mock.calls[0][1]).toEqual({ name: { en: 'Album', el: 'Λεύκωμα' }, description: null, cardLabel: null });
    });

    it("changes the vendors' settings, and only while the module is on", async () => {
        api.patch.mockResolvedValue({});
        openPage(MODULES);
        const feed = await product('Social Feed');
        fireEvent.click(feed.getByRole('button', { name: 'Settings' }));
        const dialog = within(await screen.findByRole('dialog', { name: 'Vendors' }));
        const most = await dialog.findByRole('spinbutton', { name: 'Max vendors' });
        expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
        fireEvent.change(most, { target: { value: '8' } });
        fireEvent.click(dialog.getByRole('button', { name: 'Save' }));
        await waitFor(() =>
            expect(api.patch).toHaveBeenCalledWith('/api/admin/event-types/WEDDING/modules/vendors', {
                defaultConfig: { ...VENDORS_CONFIG, maxVendors: 8 },
            }),
        );
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        fireEvent.click(feed.getByRole('switch', { name: 'Vendors' }));
        expect(feed.queryByRole('button', { name: 'Settings' })).toBeNull();
    });
});
