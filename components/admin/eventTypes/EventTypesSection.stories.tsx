import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { withAdminShell } from '@/.storybook/adminShell';
import { copyFor } from '@/.storybook/copy';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { moduleChoicesFixture, moduleRowsFixture } from '@/components/admin/__fixtures__/moduleChoices';
import { EVENT_TYPES, eventTypeFixture } from '@/components/admin/__fixtures__/plansSection';
import {
    GB,
    NEW_PRICE_TABLE,
    PRICE_SETTINGS,
    priceTableFixture,
    refusalFixture,
    reviewFixture,
    rowsOf,
    WEDDING_LINES,
    WEDDING_PRICES,
} from '@/components/admin/__fixtures__/priceTables';
import { EventTypesSection } from '@/components/admin/eventTypes/EventTypesSection';
import type { PriceTableResponseDto, PriceTableReviewDto } from '@/lib/api/types';

const TYPES = [...EVENT_TYPES.slice(0, 2), eventTypeFixture('BIRTHDAY', 'Birthday', 'Γενέθλια'), EVENT_TYPES[2]];
// Social Feed in one size, and no Wishbook packages: the shortest row a type on sale can have.
const BIRTHDAY_LINES = WEDDING_LINES.filter(({ product, guests }) => ['INVITATION', 'QR', 'WISHBOOK'].includes(product) || guests === 100);
const TABLES: Record<string, PriceTableResponseDto> = {
    WEDDING: priceTableFixture(),
    BAPTISM: { ...NEW_PRICE_TABLE, eventType: 'BAPTISM', oldPlans: [] },
    BIRTHDAY: priceTableFixture({
        eventType: 'BIRTHDAY',
        canRestore: false,
        prices: { ...WEDDING_PRICES, storageBytes: 15 * GB, feed: { ...WEDDING_PRICES.feed, every: null, addAmountMinor: null, to: null } },
        rows: rowsOf(BIRTHDAY_LINES),
    }),
    REUNION: { ...NEW_PRICE_TABLE, eventType: 'REUNION' },
};

// The names and the vendors' settings of a type, as the Modules tab's drawers read them.
const MODULE_ROWS = moduleRowsFixture({ playlist: { en: 'Songs', el: 'Τραγούδια' } });

const answers = (review: PriceTableReviewDto = reviewFixture()) => [
    http.get('*/api/admin/platform-event-types', () => HttpResponse.json(TYPES)),
    http.get('*/api/admin/event-types/:eventType/modules/choices', () => HttpResponse.json(moduleChoicesFixture())),
    http.get('*/api/admin/event-types/:eventType/modules', () => HttpResponse.json(MODULE_ROWS)),
    http.get('*/api/admin/price-settings', () => HttpResponse.json(PRICE_SETTINGS)),
    http.get('*/api/admin/price-tables/:eventType', ({ params }) => HttpResponse.json(TABLES[String(params.eventType)])),
    http.post('*/api/admin/price-tables/:eventType/review', () => HttpResponse.json(review)),
    http.post('*/api/admin/price-settings/review', () =>
        HttpResponse.json({
            ranges: [
                { field: 'TWO_PRODUCTS', min: 0, max: 34, refusedBy: [] },
                { field: 'THREE_PRODUCTS', min: 0, max: 24, refusedBy: ['BIRTHDAY'] },
                { field: 'WITH_FEED', min: 0, max: 59, refusedBy: [] },
            ],
            types: [
                reviewFixture(),
                reviewFixture({
                    eventType: 'BIRTHDAY',
                    lines: BIRTHDAY_LINES,
                    refusals: [
                        refusalFixture('MUST_COST_MORE', {
                            eventType: 'BIRTHDAY',
                            product: 'ALL',
                            guests: 100,
                            otherProduct: 'FEED',
                            otherGuests: 100,
                        }),
                    ],
                }),
            ],
        }),
    ),
];

// The Event types page of the console: the list, and one type with its tabs.
const meta = {
    title: 'Admin/EventTypes',
    component: EventTypesSection,
    decorators: [withAdminShell],
    beforeEach({ msw }) {
        window.location.hash = '#event-types';
        msw.use(...answers());
        return () => {
            window.location.hash = '';
        };
    },
} satisfies Meta<typeof EventTypesSection>;

export default meta;
type Story = StoryObj<typeof meta>;

const pageOf = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

export const List: Story = {
    async play({ canvasElement }) {
        await waitFor(() => expect(within(canvasElement).getAllByRole('row')).toHaveLength(TYPES.length + 1));
    },
};

export const SharedDiscounts: Story = {
    async play({ canvasElement, globals }) {
        const { edit, blocks, fields } = copyFor(globals).AdminPage.eventTypesPage.shared;
        const page = pageOf(canvasElement);
        await userEvent.click(await page.findByRole('button', { name: `${edit} ${blocks.discounts}` }));
        const dialog = within(await waitForOpen('dialog'));
        const three = await dialog.findByRole('textbox', { name: fields.threePercent });
        await userEvent.clear(three);
        await userEvent.type(three, '40');
        await waitFor(() => expect(three).toBeInvalid());
    },
};

const openPrices =
    (eventType: string, review?: PriceTableReviewDto): NonNullable<Story['beforeEach']> =>
    ({ msw }) => {
        window.location.hash = `#event-types/${eventType}/prices`;
        msw.use(...answers(review));
    };

export const Prices: Story = {
    beforeEach: openPrices('WEDDING'),
    async play({ canvasElement, globals }) {
        const { products } = copyFor(globals).AdminPage.eventTypesPage;
        await userEvent.click(await pageOf(canvasElement).findByRole('textbox', { name: products.QR }));
    },
};

// A new price, and what it does to the packages it is part of.
export const PriceChanged: Story = {
    beforeEach: openPrices(
        'WEDDING',
        reviewFixture({
            lines: WEDDING_LINES.map((line) => {
                const next: Partial<Record<typeof line.product, number>> = {
                    QR: 3_499,
                    INVITATION_QR: 9_399,
                    QR_WISHBOOK: 4_899,
                    INVITATION_QR_BOOK: 10_599,
                };
                const priceAmountMinor = next[line.product];
                return priceAmountMinor ? { ...line, priceAmountMinor, sumAmountMinor: line.sumAmountMinor + 500 } : line;
            }),
        }),
    ),
    async play({ canvasElement, globals }) {
        const { products } = copyFor(globals).AdminPage.eventTypesPage;
        const page = pageOf(canvasElement);
        const qr = await page.findByRole('textbox', { name: products.QR });
        await userEvent.clear(qr);
        await userEvent.type(qr, '34.99');
        await waitFor(() => expect(page.getByRole('button', { name: copyFor(globals).AdminPage.plans.priceTable.putOnSale })).toBeEnabled());
    },
};

export const PriceRefused: Story = {
    beforeEach: openPrices(
        'WEDDING',
        reviewFixture({ refusals: [refusalFixture('MUST_COST_MORE', { product: 'INVITATION_QR', otherProduct: 'INVITATION' })] }),
    ),
    async play({ canvasElement, globals }) {
        const { products } = copyFor(globals).AdminPage.eventTypesPage;
        const qr = await pageOf(canvasElement).findByRole('textbox', { name: products.QR });
        await userEvent.clear(qr);
        await userEvent.type(qr, '5');
        await waitFor(() => expect(qr).toBeInvalid());
    },
};

export const NotOnSale: Story = { beforeEach: openPrices('BAPTISM') };

export const LeavingWithoutSaving: Story = {
    beforeEach: openPrices('WEDDING'),
    async play({ canvasElement, globals }) {
        const { products, title } = copyFor(globals).AdminPage.eventTypesPage;
        const page = pageOf(canvasElement);
        await userEvent.type(await page.findByRole('textbox', { name: products.INVITATION }), '0');
        await userEvent.click(page.getByRole('button', { name: title }));
        await expect(await waitForOpen('dialog')).toBeInTheDocument();
    },
};

const openModules: Story['beforeEach'] = ({ msw }) => {
    window.location.hash = '#event-types/WEDDING/modules';
    msw.use(...answers());
};

export const Modules: Story = {
    beforeEach: openModules,
    async play({ canvasElement }) {
        await waitFor(() => expect(within(canvasElement).getAllByRole('switch').length).toBeGreaterThan(20));
    },
};

// Something switched on and something switched off, before it is saved.
export const ModulesChanged: Story = {
    beforeEach: openModules,
    async play({ canvasElement, globals }) {
        const { Modules: names, InvitationEditor } = copyFor(globals);
        const page = pageOf(canvasElement);
        await userEvent.click(await page.findByRole('switch', { name: InvitationEditor.sectionNames.faq }));
        await userEvent.click(page.getByRole('switch', { name: names.playlist.name }));
        await expect(page.getByRole('status')).toHaveTextContent(names.playlist.name);
    },
};

export const ModuleNames: Story = {
    beforeEach: openModules,
    async play({ canvasElement, globals }) {
        await userEvent.click(await pageOf(canvasElement).findByRole('button', { name: copyFor(globals).AdminPage.eventTypesPage.modules.rename }));
        const dialog = within(await waitForOpen('dialog'));
        await waitFor(() => expect(dialog.getAllByRole('group').length).toBeGreaterThan(3));
    },
};

export const VendorSettings: Story = {
    beforeEach: openModules,
    async play({ canvasElement, globals }) {
        await userEvent.click(await pageOf(canvasElement).findByRole('button', { name: copyFor(globals).AdminPage.eventTypesPage.modules.settings }));
        const dialog = within(await waitForOpen('dialog'));
        await expect(await dialog.findAllByRole('spinbutton')).not.toHaveLength(0);
    },
};
