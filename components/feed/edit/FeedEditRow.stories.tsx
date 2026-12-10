import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { onDarkPage } from '@/.storybook/pageTone';
import { FeedEditRow } from '@/components/feed/edit/FeedEditRow';

const meta = {
    title: 'Feed/Edit/FeedEditRow',
    component: FeedEditRow,
    parameters: { layout: 'fullscreen' },
    args: {
        saving: false,
        failed: false,
        previewing: false,
        canUndo: true,
        canRedo: false,
        onPreview: fn(),
        onTheme: fn(),
        onUndo: fn(),
        onRedo: fn(),
        onCancel: fn(),
        onSave: fn(),
    },
    decorators: [
        (Story) => (
            <div className="mx-auto max-w-2xl bg-event py-2">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof FeedEditRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Editing: Story = {};

// Nothing changed yet: Undo and Redo are greyed (KAN-329).
export const NothingToUndo: Story = { args: { canUndo: false, canRedo: false } };

export const UndoAndRedo: Story = { args: { canUndo: true, canRedo: true } };

export const Previewing: Story = { args: { previewing: true } };

export const Saving: Story = { args: { saving: true } };

export const SaveFailed: Story = { args: { failed: true } };

export const OnDarkPage: Story = { decorators: [onDarkPage] };

// A 360 px phone, the narrowest all six must fit on (the Greek words are the longest).
const onNarrowPhone: Story = {
    tags: ['visual-mobile-only'],
    decorators: [
        (Story) => (
            <div className="w-[360px]">
                <Story />
            </div>
        ),
    ],
    globals: { viewport: { value: 'mobile' } },
};

export const NarrowPhone: Story = onNarrowPhone;

export const NarrowPhoneSaving: Story = { ...onNarrowPhone, args: { saving: true } };

// An event without Save my date: no Theme.
export const WithoutTheme: Story = { args: { onTheme: undefined } };
