import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { onDarkPage } from '@/.storybook/pageTone';
import { FEED_EDIT_ROW_BUTTON, FeedEditRow } from '@/components/feed/edit/FeedEditRow';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';

const meta = {
    title: 'Feed/Edit/FeedEditRow',
    component: FeedEditRow,
    parameters: { layout: 'fullscreen' },
    args: { saving: false, failed: false, previewing: false, onPreview: fn(), onCancel: fn(), onSave: fn(), onTour: fn(), modeSwitch: <FeedModeSwitch mode="invitation" onSelect={fn()} /> },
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

export const Previewing: Story = { args: { previewing: true } };

export const Saving: Story = { args: { saving: true } };

export const SaveFailed: Story = { args: { failed: true } };

export const OnDarkPage: Story = { decorators: [onDarkPage] };

// A 360 px phone, the narrowest it all must fit on (the Greek words are the longest).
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

// A visitor's invitation, which saves by itself: its state at the left, and a button of its own at the right.
const savesByItself = {
    modeSwitch: null,
    action: (
        <button type="button" className={FEED_EDIT_ROW_BUTTON}>
            Publish
        </button>
    ),
};

export const SavedByItself: Story = { args: { ...savesByItself, autosave: { status: 'saved', retry: fn() } } };

export const NotSavedByItself: Story = { args: { ...savesByItself, autosave: { status: 'error', retry: fn() } } };

// An admin editing a theme's feed version: no switch and no tour.
export const ThemeVersion: Story = { args: { modeSwitch: null, onTour: undefined } };
