import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { expect, fn, userEvent, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { waitForOpen } from '@/.storybook/waitForOpen';
import {
    combinationTableFixture,
    FIRST_REVIEW,
    NEW_PRICE_TABLE,
    priceTableFixture,
    REFUSED_REVIEW,
} from '@/components/admin/__fixtures__/priceTables';
import { PriceTableDrawer } from '@/components/admin/priceTable/PriceTableDrawer';

const REVIEW_URL = '*/api/admin/price-tables/:eventType/review';

// Edit prices: the table as fields, then the server's review, then Put on sale.
const meta = {
    title: 'Admin/Plans/EditPrices',
    component: PriceTableDrawer,
    args: { open: true, table: priceTableFixture(), eventTypeName: 'Wedding', onCloseAction: fn(), onClosedAction: fn(), onSavedAction: fn() },
    async play() {
        await expect(await waitForOpen('dialog')).toBeInTheDocument();
    },
} satisfies Meta<typeof PriceTableDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

type PlayContext = Parameters<NonNullable<Story['play']>>[0];

async function typeAPriceAndReview({ globals }: PlayContext) {
    const dialog = within(await waitForOpen('dialog'));
    const copy = copyFor(globals);
    const field = within(dialog.getByRole('group', { name: copy.PlanNames.products.QR })).getByLabelText(
        new RegExp(`^${copy.AdminPage.fields.price}`),
    );
    await userEvent.clear(field);
    await userEvent.type(field, '1.234,50');
    await userEvent.click(dialog.getByRole('button', { name: copy.AdminPage.accounts.provision.review }));
    return { dialog, copy };
}

export const Saved: Story = {};

// A type that never had a table: one empty size to start with.
export const FirstPrices: Story = { args: { table: NEW_PRICE_TABLE } };

// The server also sells the invitation in combinations: only the ones whose products all have prices can be added up.
export const Combinations: Story = { args: { table: combinationTableFixture() } };

export const Unreadable: Story = {
    async play({ globals }) {
        const dialog = within(await waitForOpen('dialog'));
        const copy = copyFor(globals);
        const [guests] = dialog.getAllByRole('textbox', { name: copy.ManagePage.rsvpGuests.title });
        await userEvent.clear(guests);
        await userEvent.type(guests, '0');
        for (const field of dialog.getAllByRole('textbox').slice(0, 2)) await userEvent.type(field, 'x');
        await userEvent.tab();
        await expect(dialog.getByText(copy.AdminPage.plans.grid.cell.invalidStorage)).toBeInTheDocument();
    },
};

export const Review: Story = {
    beforeEach({ msw }) {
        msw.use(http.post(REVIEW_URL, () => HttpResponse.json(FIRST_REVIEW)));
    },
    async play(context) {
        const { dialog, copy } = await typeAPriceAndReview(context);
        await expect(await dialog.findByRole('button', { name: copy.AdminPage.plans.priceTable.putOnSale })).toBeEnabled();
    },
};

export const ReviewRefused: Story = {
    beforeEach({ msw }) {
        msw.use(http.post(REVIEW_URL, () => HttpResponse.json(REFUSED_REVIEW)));
    },
    async play(context) {
        const { dialog, copy } = await typeAPriceAndReview(context);
        await expect(await dialog.findByRole('button', { name: copy.AdminPage.plans.priceTable.putOnSale })).toBeDisabled();
    },
};

// Closing with something typed asks first.
export const DiscardChanges: Story = {
    async play({ globals }) {
        const dialog = within(await waitForOpen('dialog'));
        await userEvent.type(dialog.getAllByRole('textbox')[0], '1');
        await userEvent.keyboard('{Escape}');
        const { discardBody } = copyFor(globals).AdminPage.plans.priceTable;
        await expect(await within(document.body).findByText(discardBody)).toBeInTheDocument();
    },
};

// Somebody saved in between: the newer table, with what was typed here kept.
export const ChangedMeanwhile: Story = {
    beforeEach({ msw }) {
        msw.use(
            http.post(REVIEW_URL, () => HttpResponse.json({ errorCode: 5236, details: { eventTypes: ['WEDDING'] } }, { status: 409 })),
            http.get('*/api/admin/price-tables/:eventType', () => HttpResponse.json(priceTableFixture({ version: 'v2' }))),
        );
    },
    async play(context) {
        const { dialog, copy } = await typeAPriceAndReview(context);
        await expect(await dialog.findByText(copy.AdminPage.plans.priceTable.stale)).toBeInTheDocument();
        await expect(dialog.getByDisplayValue('1.234,50')).toBeInTheDocument();
    },
};
