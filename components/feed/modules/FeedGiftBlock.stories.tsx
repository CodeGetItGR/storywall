import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { ComponentProps } from 'react';
import { fn } from 'storybook/test';

import { FeedEditBlock } from '@/components/feed/edit/FeedEditBlock';
import { FeedGiftBlock } from '@/components/feed/modules/FeedGiftBlock';
import { feedModuleSection } from '@/lib/feedModuleBlocks';

const ACCOUNT = { iban: 'GR1601101250000000012300695', accountHolder: 'Μαρία Παπαδοπούλου', bankName: 'Εθνική Τράπεζα', note: null };

// On a theme's own sections: Feed/Layout/InvitationGifts.
const meta = {
    title: 'Feed/Modules/FeedGiftBlock',
    component: FeedGiftBlock,
    args: { name: 'Gifts', account: ACCOUNT },
    decorators: [
        (Story) => (
            <div className="max-w-md bg-[#f4efe9] py-6">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof FeedGiftBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

// The account's details in place, with the copy button.
export const Account: Story = {};

// With the host's note above them.
export const WithNote: Story = { args: { account: { ...ACCOUNT, note: 'Η παρουσία σας είναι το πιο όμορφο δώρο.\nΣας ευχαριστούμε!' } } };

// The longest IBAN there is (Malta), on a narrow phone: two lines, broken at a space.
export const LongIbanNarrow: Story = {
    args: { account: { ...ACCOUNT, iban: 'MT84MALT011000012345MTLCAST001S' } },
    decorators: [
        (Story) => (
            <div className="w-[300px] bg-[#f4efe9] py-6">
                <Story />
            </div>
        ),
    ],
};

// The setup guide before the host has typed anything: what will go where.
export const NothingTyped: Story = { args: { account: { iban: '', accountHolder: '', bankName: '', note: null } } };

const section = feedModuleSection('wishlist', () => 'wishlist');
const controls = { canHide: true, canDelete: true, movable: true, canMoveUp: true, canMoveDown: true };
const actions = { onSelect: fn(), onToggleVisible: fn(), onDelete: fn() };

function EditModeBlock(args: ComponentProps<typeof FeedGiftBlock>) {
    return (
        <DndContext>
            <SortableContext items={['wishlist']}>
                <FeedEditBlock section={section} name={args.name} controls={controls} selected actions={actions} onCard>
                    <FeedGiftBlock {...args} underTools />
                </FeedEditBlock>
            </SortableContext>
        </DndContext>
    );
}

// Edit mode: the block's tools at the top of the card.
export const EditMode: Story = { render: (args) => <EditModeBlock {...args} /> };
