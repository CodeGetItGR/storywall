import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { FeedEditHistory } from '@/components/feed/edit/FeedEditHistory';

const meta = {
    title: 'Feed/Edit/FeedEditHistory',
    component: FeedEditHistory,
    parameters: { layout: 'fullscreen' },
    globals: { viewport: { value: 'mobile' } },
    args: { canUndo: true, canRedo: false, onUndo: fn(), onRedo: fn() },
    decorators: [
        (Story) => (
            <div className="h-screen bg-event">
                <Story />
                <div data-docked="true" aria-hidden="true" className="fixed inset-x-2 bottom-2 h-14 rounded-[14px] bg-[#2b2724]" />
            </div>
        ),
    ],
} satisfies Meta<typeof FeedEditHistory>;

export default meta;
type Story = StoryObj<typeof meta>;

// Drawn only while the host types on a phone: just above the text bar docked over the keyboard (KAN-330). The dark strip
// stands in for that bar. Something to undo, nothing to redo yet.
export const AfterAnEdit: Story = {};

export const NothingToUndo: Story = { args: { canUndo: false } };

export const UndoAndRedo: Story = { args: { canRedo: true } };

export const Saving: Story = { args: { disabled: true, canRedo: true } };

