import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { ComponentProps } from 'react';
import { fn } from 'storybook/test';

import { FeedEditBlock } from '@/components/feed/edit/FeedEditBlock';
import { FeedVendorsBlock } from '@/components/feed/modules/FeedVendorsBlock';
import { FEED_VENDORS } from '@/components/feed/modules/feedVendorsFixtures';
import { feedModuleSection } from '@/lib/feedModuleBlocks';

const meta = {
    title: 'Feed/Modules/FeedVendorsBlock',
    component: FeedVendorsBlock,
    args: { name: 'Vendors', vendors: FEED_VENDORS, loading: false, onOpen: fn() },
    decorators: [
        (Story) => (
            <div className="max-w-md bg-[#f4efe9] py-6">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof FeedVendorsBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

// L1: one row per listed vendor, with a logo or the plain icon, the name and the type.
export const WithVendors: Story = {};

// A long business name stays on one line.
export const LongName: Story = {
    args: { vendors: [{ ...FEED_VENDORS[0], businessName: 'Lens & Light Wedding Photography and Films Studio' }, ...FEED_VENDORS.slice(1)] },
};

const section = feedModuleSection('vendors', () => 'vendors');
const controls = { canHide: true, canDelete: true, movable: true, canMoveUp: true, canMoveDown: true };
const actions = { onToggleVisible: fn(), onDelete: fn(), onOpenSettings: fn(), onMenuOpenChange: fn() };

function InEditMode(props: ComponentProps<typeof FeedVendorsBlock>) {
    return (
        <DndContext>
            <SortableContext items={['vendors']}>
                <FeedEditBlock section={section} name={props.name} controls={controls} hasSettings={false} actions={actions} onCard>
                    <FeedVendorsBlock {...props} underTools />
                </FeedEditBlock>
            </SortableContext>
        </DndContext>
    );
}

// Edit mode: the block under its tools.
export const EditMode: Story = { render: (args) => <InEditMode {...args} /> };

// A dark theme: the card stays white.
export const DarkTheme: Story = {
    decorators: [
        (Story) => (
            <div className="bg-[#1f1b2d] py-6">
                <Story />
            </div>
        ),
    ],
};

// Edit mode with no listed vendor: the block stays, with the Vendors page's empty line. Guests see nothing.
export const EditModeEmpty: Story = { args: { vendors: [] }, render: (args) => <InEditMode {...args} /> };
