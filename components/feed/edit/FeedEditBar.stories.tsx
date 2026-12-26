import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { FeedEditBar, type FeedEditBarProps } from '@/components/feed/edit/FeedEditBar';

const args: FeedEditBarProps = { span: null, onSettings: fn(), onThemes: fn(), onAdd: fn(), onUndo: fn(), onRedo: null };

const meta: Meta<typeof FeedEditBar> = {
    title: 'Feed/Edit/FeedEditBar',
    component: FeedEditBar,
    parameters: { layout: 'fullscreen' },
    args,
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

// A section is selected, and something was changed.
export const SectionSelected: Story = {};

// As edit mode opens.
export const NothingSelected: Story = { args: { onSettings: null, onUndo: null } };

export const Saving: Story = { args: { disabled: true } };

// An admin's theme: no Themes.
export const AdminTheme: Story = { args: { onThemes: undefined } };
