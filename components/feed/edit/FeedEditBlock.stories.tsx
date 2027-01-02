import '@/components/event/feedBackdrop.css';

import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { CSSProperties } from 'react';
import { fn } from 'storybook/test';

import { FeedEditBlock } from '@/components/feed/edit/FeedEditBlock';
import { eventThemeStyle } from '@/lib/eventTheme';
import { newFeedBlock } from '@/lib/feedLayout';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const section = { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' };

const meta = {
    title: 'Feed/Edit/FeedEditBlock',
    component: FeedEditBlock,
    decorators: [
        (Story) => (
            <DndContext>
                <SortableContext items={['dress']}>
                    <Story />
                </SortableContext>
            </DndContext>
        ),
    ],
    args: {
        section,
        // Story data standing in for the translated block name.
        name: 'Dress code',
        controls: { canHide: true, canDelete: true, movable: true, canMoveUp: true, canMoveDown: false },
        actions: {
            onToggleVisible: fn(),
            onDelete: fn(),
            onSelect: fn(),
        },
        children: <div className="h-40 bg-[#f4efe9]" />,
    },
} satisfies Meta<typeof FeedEditBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Visible: Story = {};
export const Hidden: Story = { args: { section: { ...section, visible: false } } };
// The cover, selected: nothing to remove, hide or drag.
export const Cover: Story = {
    args: {
        selected: true,
        section: newFeedBlock('feedCover'),
        name: 'Cover',
        controls: { canHide: false, canDelete: false, movable: false, canMoveUp: false, canMoveDown: false },
    },
};
// Selected: dashed lines above and below, and its tools.
export const Selected: Story = { args: { selected: true } };
export const SelectedHidden: Story = { args: { selected: true, section: { ...section, visible: false, membersOnly: true } } };
// One of its photos is on its way.
export const UploadingPhoto: Story = { args: { uploading: true }, tags: ['visual-skip'] };

// On a Save my date theme: no strip above the block, the tools float over it on the page.
export const OnThemedPage: Story = {
    args: { selected: true },
    decorators: [
        (Story) => (
            <div
                className="feed-backdrop bg-event p-4"
                style={eventThemeStyle('#EFE7EC') as CSSProperties}
            >
                <Story />
            </div>
        ),
    ],
};
