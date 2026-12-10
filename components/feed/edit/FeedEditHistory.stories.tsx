import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { FeedEditHistory } from '@/components/feed/edit/FeedEditHistory';

const meta = {
    title: 'Feed/Edit/FeedEditHistory',
    component: FeedEditHistory,
    parameters: { layout: 'fullscreen' },
    args: { canUndo: true, canRedo: false, onUndo: fn(), onRedo: fn() },
    decorators: [
        (Story) => (
            <div className="h-screen bg-event">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof FeedEditHistory>;

export default meta;
type Story = StoryObj<typeof meta>;

// At the bottom-left of the screen: something to undo, nothing to redo yet.
export const AfterAnEdit: Story = {};

export const NothingToUndo: Story = { args: { canUndo: false } };

export const UndoAndRedo: Story = { args: { canRedo: true } };

export const Saving: Story = { args: { disabled: true, canRedo: true } };
