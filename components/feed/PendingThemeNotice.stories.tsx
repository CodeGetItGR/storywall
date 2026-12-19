import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PendingThemeNotice } from '@/components/feed/PendingThemeNotice';

const meta = {
    title: 'Feed/PendingThemeNotice',
    component: PendingThemeNotice,
    args: { eventId: 'event-1', onDismiss: fn() },
} satisfies Meta<typeof PendingThemeNotice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
