import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { GuestChoicesList } from '@/components/manage/invitations/GuestChoicesList';

const EDIT_HREF = '/events/evt-story/feed?edit=blocks';

const meta = {
    title: 'Manage/Invitations/GuestChoicesList',
    component: GuestChoicesList,
    decorators: [
        (Story) => (
            <div className="max-w-[340px] p-5">
                <Story />
            </div>
        ),
    ],
    args: { rows: ['invitation', 'upload', 'wish', 'join'], invitationEditHref: EDIT_HREF },
} satisfies Meta<typeof GuestChoicesList>;

export default meta;
type Story = StoryObj<typeof meta>;

// Every choice, with Edit on the invitation's row.
export const AllChoices: Story = {
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals);
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { name: copy.ManagePage.invitationsQr.guestsSee })).toBeVisible();
        await expect(canvas.getByText(copy.QrCodePage.choices.invitation)).toBeVisible();
        await expect(canvas.getByRole('link', { name: copy.ManagePage.invitation.edit })).toHaveAttribute('href', EDIT_HREF);
    },
};

// A planner, or a host whose event can no longer change: the same list, without Edit.
export const ReadOnly: Story = {
    args: { invitationEditHref: null },
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals);
        const canvas = within(canvasElement);
        await expect(canvas.getByText(copy.QrCodePage.choices.invitation)).toBeVisible();
        await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
    },
};

// No photo uploads, wishbook or invitation: joining is all the code offers.
export const JoinOnly: Story = {
    args: { rows: ['join'] },
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).QrCodePage.choices;
        const canvas = within(canvasElement);
        await expect(canvas.getByText(copy.join)).toBeVisible();
        await expect(canvas.queryByText(copy.invitation)).not.toBeInTheDocument();
    },
};
