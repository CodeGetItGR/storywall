import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { FeedInvitationTopRow } from '@/components/feed/layout/FeedInvitationTopRow';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';

const noop = () => undefined;

const meta = {
    title: 'Feed/Layout/FeedInvitationTopRow',
    component: FeedInvitationTopRow,
    parameters: { layout: 'fullscreen' },
    decorators: [
        (Story) => (
            // Stands in for the cover the row lies over.
            <div className="relative mx-auto h-64 max-w-2xl bg-surface-muted">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof FeedInvitationTopRow>;

export default meta;
type Story = StoryObj<typeof meta>;

// Phones: the switch over the cover. A computer has it in the right sidebar.
export const SwitchOnly: Story = {
    args: { modeSwitch: <FeedModeSwitch mode="invitation" onSelect={noop} /> },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};
