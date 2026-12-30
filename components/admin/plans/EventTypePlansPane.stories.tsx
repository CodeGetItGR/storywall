import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { expect, userEvent, within } from 'storybook/test';

import { withAdminShell } from '@/.storybook/adminShell';
import { copyFor } from '@/.storybook/copy';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { EVENT_TYPES, MODULE_MATRIX, plansOfTable, plansSectionFixture } from '@/components/admin/__fixtures__/plansSection';
import { FIRST_REVIEW, NEW_PRICE_TABLE, priceTableFixture, REFUSED_REVIEW } from '@/components/admin/__fixtures__/priceTables';
import { AdminNavigationProvider } from '@/components/admin/AdminNavigationContext';
import { EventTypePlansPane } from '@/components/admin/plans/EventTypePlansPane';
import type { PriceTableResponseDto } from '@/lib/api/types';

const ON_SALE = priceTableFixture({ discountCodes: FIRST_REVIEW.discountCodes, addons: FIRST_REVIEW.addons });
const RESTORED = priceTableFixture({
    status: 'OFF_SALE',
    canRestore: false,
    rows: ON_SALE.rows.map((row) => (row.status === 'LIVE' ? { ...row, status: 'OFF_SALE' } : row)),
    oldPlans: ON_SALE.oldPlans.map((plan) => ({ ...plan, onSale: true, assignable: true, replacedAt: null })),
});

const TABLE_URL = '*/api/admin/price-tables/:eventType';
const answers = (table: PriceTableResponseDto) => [
    http.get(TABLE_URL, ({ params }) => HttpResponse.json({ ...table, eventType: params.eventType })),
    http.get('*/api/admin/event-types/:eventType/modules', () => HttpResponse.json(MODULE_MATRIX)),
    http.get('*/api/admin/plan-tiers/:planId/modules', () => HttpResponse.json([])),
];

// One event type in Plans, with its price table first.
const meta = {
    title: 'Admin/Plans/EventType',
    component: EventTypePlansPane,
    args: { eventType: EVENT_TYPES[0], section: plansSectionFixture(plansOfTable(ON_SALE)) },
    decorators: [
        (Story) => (
            <AdminNavigationProvider>
                <div className="p-4">
                    <Story />
                </div>
            </AdminNavigationProvider>
        ),
        withAdminShell,
    ],
    beforeEach({ msw }) {
        msw.use(...answers(ON_SALE));
    },
} satisfies Meta<typeof EventTypePlansPane>;

export default meta;
type Story = StoryObj<typeof meta>;

const pageOf = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

export const OnSale: Story = {
    async play({ canvasElement, globals }) {
        const copy = copyFor(globals);
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: new RegExp(`^${copy.AdminPage.plans.priceTable.oldPlans}`) }));
        await userEvent.click(canvas.getAllByRole('button', { name: copy.ManagePage.setupChecklist.expand })[0]);
        await expect(canvas.getByText('MARIA10')).toBeVisible();
    },
};

// Before the first save the plans made by hand are what sells, so they stay as they were.
export const BeforeTheFirstSave: Story = {
    args: { section: plansSectionFixture(plansOfTable(NEW_PRICE_TABLE)) },
    beforeEach({ msw }) {
        msw.use(...answers(NEW_PRICE_TABLE));
    },
};

export const OldPlansRestored: Story = {
    args: { section: plansSectionFixture(plansOfTable(RESTORED)) },
    beforeEach({ msw }) {
        msw.use(...answers(RESTORED));
    },
};

// A server from before price tables answers 404: the screen of today.
export const OlderServer: Story = {
    args: { section: plansSectionFixture(plansOfTable(NEW_PRICE_TABLE)) },
    beforeEach({ msw }) {
        msw.use(http.get(TABLE_URL, () => HttpResponse.json({ status: 404 }, { status: 404 })));
    },
};

export const PlanOfTheTable: Story = {
    async play({ canvasElement, globals }) {
        const { details } = copyFor(globals).AdminPage.plans.sections;
        await userEvent.click((await pageOf(canvasElement).findAllByRole('button', { name: new RegExp(`^${details}`) }))[4]);
        await expect(await waitForOpen('dialog')).toBeInTheDocument();
    },
};

export const RestoreOldPlans: Story = {
    async play({ canvasElement, globals }) {
        const { restore } = copyFor(globals).AdminPage.plans.priceTable;
        await userEvent.click(await pageOf(canvasElement).findByRole('button', { name: restore }));
        await expect(await waitForOpen('dialog')).toBeInTheDocument();
    },
};

export const CopyPickTypes: Story = {
    async play({ canvasElement, globals }) {
        const { copy } = copyFor(globals).AdminPage.plans.priceTable;
        const page = pageOf(canvasElement);
        await userEvent.click(await page.findByRole('button', { name: copy }));
        await waitForOpen('dialog');
        for (const checkbox of page.getAllByRole('checkbox', { hidden: false }).slice(-2)) await userEvent.click(checkbox);
    },
};

export const CopyReview: Story = {
    beforeEach({ msw }) {
        msw.use(
            http.post('*/api/admin/price-tables/:eventType/copy/review', () =>
                HttpResponse.json([
                    { ...FIRST_REVIEW, eventType: 'BAPTISM' },
                    { ...REFUSED_REVIEW, eventType: 'REUNION' },
                ]),
            ),
        );
    },
    async play(context) {
        await CopyPickTypes.play!(context);
        const page = pageOf(context.canvasElement);
        await userEvent.click(page.getByRole('button', { name: copyFor(context.globals).AdminPage.accounts.provision.review }));
        await expect(await page.findByRole('button', { name: copyFor(context.globals).AdminPage.plans.priceTable.putOnSale })).toBeDisabled();
    },
};
