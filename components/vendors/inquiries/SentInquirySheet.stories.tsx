import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { SentInquirySheet } from '@/components/vendors/inquiries/SentInquirySheet';

const meta = {
    title: 'Vendors/Inquiries/SentInquirySheet',
    component: SentInquirySheet,
    args: {
        name: 'Lens & Light',
        inquiry: {
            eventDate: '2027-06-12',
            phone: '+30 690 000 0000',
            email: 'maria@example.com',
            note: 'We are planning an evening ceremony in Nafplio.',
            sentAt: '2026-06-14T10:00:00Z',
        },
        isLoading: false,
        loadError: null,
        withdrawError: null,
        onWithdrawAction: fn(),
        onCloseAction: fn(),
    },
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SentInquirySheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sent: Story = {};

export const EmailOnly: Story = {
    args: { inquiry: { eventDate: '2027-06-12', phone: null, email: 'maria@example.com', note: null, sentAt: '2026-06-14T10:00:00Z' } },
};

export const Loading: Story = {
    args: { inquiry: null, isLoading: true },
};

// The confirmation shown in place of the sheet. Its copy follows the toolbar's language.
export const ConfirmWithdraw: Story = {
    render: (_args, { globals }) => {
        const copy = copyFor(globals).Vendors.inquiry;
        return (
            <ConfirmActionModal
                open
                variant="sheet"
                title={copy.withdrawTitle}
                body={copy.withdrawBody}
                confirmLabel={copy.withdrawConfirm}
                cancelLabel={copy.keep}
                onCloseAction={fn()}
                onConfirmAction={fn()}
            />
        );
    },
};
