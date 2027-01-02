import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { EmptyInvitationCard } from '@/components/feed/EmptyInvitationCard';

// A host's invitation with no blocks yet (KAN-326).
const meta = {
    title: 'Feed/EmptyInvitationCard',
    component: EmptyInvitationCard,
    args: { onEdit: fn() },
} satisfies Meta<typeof EmptyInvitationCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    tags: ['visual-mobile-only'],
    play: async ({ args, canvasElement, globals }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: copyFor(globals).FeedPage.emptyInvitationAction }));
        await expect(args.onEdit).toHaveBeenCalled();
    },
};
