import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { UnreadableInvitationNotice } from '@/components/feed/UnreadableInvitationNotice';

const meta = {
    title: 'Feed/UnreadableInvitationNotice',
    component: UnreadableInvitationNotice,
    args: { onRefresh: fn(), className: 'mx-4 mt-3' },
} satisfies Meta<typeof UnreadableInvitationNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
