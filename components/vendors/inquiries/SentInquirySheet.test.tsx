import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SentInquirySheet } from '@/components/vendors/inquiries/SentInquirySheet';
import messages from '@/messages/en.json';

const INQUIRY = {
    eventDate: '2027-06-12',
    phone: null,
    email: 'maria@example.com',
    note: 'Summer wedding',
    sentAt: '2026-11-23T10:00:00Z',
};

function renderSheet(props: Partial<ComponentProps<typeof SentInquirySheet>> = {}) {
    const onWithdraw = vi.fn();
    render(
        <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
            <SentInquirySheet
                name="Lens & Light"
                inquiry={INQUIRY}
                isLoading={false}
                loadError={null}
                withdrawError={null}
                onWithdrawAction={onWithdraw}
                onCloseAction={vi.fn()}
                {...props}
            />
        </NextIntlClientProvider>,
    );
    return onWithdraw;
}

describe('SentInquirySheet', () => {
    afterEach(cleanup);

    it('shows what was sent, without empty fields', () => {
        renderSheet();
        expect(screen.getByRole('heading', { name: 'Ask Lens & Light' })).toBeInTheDocument();
        expect(screen.getByText('Jun 12, 2027')).toBeInTheDocument();
        expect(screen.getByText('maria@example.com')).toBeInTheDocument();
        expect(screen.getByText('Summer wedding')).toBeInTheDocument();
        expect(screen.queryByText('Phone')).toBeNull();
    });

    it('asks to withdraw', () => {
        const onWithdraw = renderSheet();
        fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
        expect(onWithdraw).toHaveBeenCalled();
    });

    it('shows a load error and no withdraw', () => {
        renderSheet({ inquiry: null, loadError: 'Something went wrong.' });
        expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.');
        expect(screen.queryByRole('button', { name: 'Withdraw' })).toBeNull();
    });

    it('shows a withdraw error', () => {
        renderSheet({ withdrawError: 'Something went wrong.' });
        expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.');
    });
});
