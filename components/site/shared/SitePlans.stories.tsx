import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { withSiteSelection } from '@/.storybook/siteSelection';
import { SitePlans } from '@/components/site/shared/SitePlans';
import { SiteShell } from '@/components/site/shared/SiteShell';
import { SITE_CONFIG, SITE_CONFIG_WITH_BIRTHDAYS } from '@/lib/site/__fixtures__/siteConfig';

const meta = {
    title: 'Site/Shared/Plans',
    component: SitePlans,
    decorators: [
        (Story) => (
            <SiteShell footer={null} header={null} page="home">
                <Story />
            </SiteShell>
        ),
        withSiteSelection,
        withAppContext,
    ],
    args: { size: 'home' },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null } },
} satisfies Meta<typeof SitePlans>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

export const ProductPage: Story = { args: { size: 'product' } };

// Its own prices, and "from" where they go up with the guests.
export const Birthday: Story = { parameters: { site: { config: SITE_CONFIG_WITH_BIRTHDAYS, eventType: 'birthday' } } };

// A product nobody can buy has no card, and the bundle has no struck price when it saves nothing.
export const SomeNotOnSale: Story = {
    parameters: {
        site: { config: { ...SITE_CONFIG, planTiers: SITE_CONFIG.planTiers.filter(({ product }) => ['QR', 'WISHBOOK', 'ALL'].includes(product!)) } },
    },
};
