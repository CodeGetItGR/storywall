import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { BusinessInEventSection } from '@/components/business/BusinessInEventSection';
import { businessEventTools } from '@/lib/business';

const meta = {
    title: 'Business/BusinessInEventSection',
    component: BusinessInEventSection,
    args: { tools: businessEventTools('PHOTOGRAPHER') },
    decorators: [
        (Story) => (
            <div className="mx-auto max-w-xl p-4">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof BusinessInEventSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Photographer: Story = {};

export const Planner: Story = {
    args: { tools: businessEventTools('PLANNER') },
};

export const Music: Story = {
    args: { tools: businessEventTools('MUSIC') },
};
