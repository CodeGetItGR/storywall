import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { UnfinishedInvitations } from '@/components/home/UnfinishedInvitations';
import type { InvitationTrialSummaryDto } from '@/lib/invitationTrial/types';

const invitation = (id: string, title: string | null): InvitationTrialSummaryDto => ({
    id,
    title,
    themeSlug: 'olive',
    themeName: 'Olive',
    eventType: 'WEDDING',
    startAt: null,
    updatedAt: '2027-01-01T10:00:00Z',
    expiresAt: '2027-01-31T10:00:00Z',
});

const meta = {
    title: 'Home/UnfinishedInvitations',
    component: UnfinishedInvitations,
    decorators: [withAppContext],
    args: { invitations: [invitation('t-1', 'Μαρία & Γιάννης'), invitation('t-2', null)] },
} satisfies Meta<typeof UnfinishedInvitations>;

export default meta;
type Story = StoryObj<typeof meta>;

// One with its names, and one that goes by its design until it has them.
export const Two: Story = {};
