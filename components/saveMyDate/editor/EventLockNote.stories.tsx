import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EventLockNote } from '@/components/saveMyDate/editor/EventLockNote';

const meta = {
    title: 'SaveMyDate/Editor/EventLockNote',
    component: EventLockNote,
    args: { source: 'schedule', href: '#schedule' },
    decorators: [
        (Story) => (
            <div className="smd-editor max-w-90 bg-white p-4">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof EventLockNote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Host: Story = { tags: ['visual-desktop-only'] };
// Someone trying a design: there is no event yet.
export const Visitor: Story = { tags: ['visual-desktop-only'], args: { href: fn() } };
