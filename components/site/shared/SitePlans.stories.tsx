import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { SitePlans } from '@/components/site/shared/SitePlans';
import { SiteShell } from '@/components/site/shared/SiteShell';
import type { SitePrice, SitePrices } from '@/lib/site/prices';

const price = (label: string, from: boolean): SitePrice => ({ amountMinor: 0, currency: 'EUR', label, from });

const PRICES: SitePrices = {
    products: { INVITATION: price('75€', true), FEED: price('89€', true), QR: price('59€', true), WISHBOOK: price('49€', false) },
    bundle: { now: price('139€', false), before: '164€', saving: '25€', feedUpgrade: '64€' },
};

const meta = {
    title: 'Site/Shared/Plans',
    component: SitePlans,
    decorators: [
        (Story) => (
            <SiteShell footer={null} header={null} page="home">
                <Story />
            </SiteShell>
        ),
        withAppContext,
    ],
    args: { prices: PRICES, size: 'home' },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null } },
} satisfies Meta<typeof SitePlans>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

export const ProductPage: Story = { args: { size: 'product' } };

// A product nobody can buy has no card, and the bundle has no struck price when it saves nothing.
export const SomeNotOnSale: Story = {
    args: { prices: { products: { QR: PRICES.products.QR, WISHBOOK: PRICES.products.WISHBOOK }, bundle: { ...PRICES.bundle!, before: null } } },
};
