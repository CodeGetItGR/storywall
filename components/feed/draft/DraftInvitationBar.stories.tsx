import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { STORY_EVENT_ID } from '@/.storybook/fixtures';
import { DraftInvitationBar } from '@/components/feed/draft/DraftInvitationBar';

const meta: Meta<typeof DraftInvitationBar> = {
    title: 'Feed/DraftInvitationBar',
    component: DraftInvitationBar,
    parameters: { layout: 'fullscreen' },
    args: { eventId: STORY_EVENT_ID, span: null, onEdit: fn() },
    decorators: [
        (Story) => (
            <div className="h-screen bg-event">
                <Story />
            </div>
        ),
    ],
};

export default meta;
type Story = StoryObj<typeof meta>;

// The host's invitation before the event is paid for.
export const Default: Story = { tags: ['visual-desktop-only'] };

export const Mobile: Story = {
    globals: { viewport: { value: 'mobile', isRotated: false } },
    tags: ['visual-mobile-only'],
};

// While the saved design is still on its way, or in an event the viewer can't change.
export const WithoutEdit: Story = { args: { onEdit: null }, tags: ['visual-desktop-only'] };
