import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BusinessHero } from '@/components/business/BusinessHero';

const meta = {
    title: 'Business/BusinessHero',
    component: BusinessHero,
    args: {
        name: 'Studio Lumen',
        logoUrl: null,
        vendorType: 'PHOTOGRAPHER',
        partner: false,
        profileState: 'ready',
        canEdit: true,
        onEditAction: fn(),
        onRetryProfileAction: fn(),
    },
    decorators: [
        (Story) => (
            <div className="mx-auto max-w-xl p-4">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof BusinessHero>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vendor: Story = {};

export const Partner: Story = {
    args: { partner: true },
};

// No profile yet: the setup card below handles it, so the row opens nothing.
export const NoProfile: Story = {
    args: { name: null, canEdit: false },
};

export const ProfileFailed: Story = {
    args: { profileState: 'failed' },
};
