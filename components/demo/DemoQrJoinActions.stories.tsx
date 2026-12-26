import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { DemoQrJoinActions } from '@/components/demo/DemoQrJoinActions';

const meta = {
    title: 'Demo/DemoQrJoinActions',
    component: DemoQrJoinActions,
    args: { plansHref: '/#pricing', demoHref: '/demo/wedding/feed' },
    decorators: [
        (Story) => (
            <div className="max-w-sm bg-background p-6">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof DemoQrJoinActions>;

export default meta;
type Story = StoryObj<typeof meta>;

// The plans, and the way back to the demo.
export const PlansAndDemo: Story = {};

// Before the demo has loaded its event: the plans only.
export const PlansOnly: Story = {
    args: { demoHref: null },
};
