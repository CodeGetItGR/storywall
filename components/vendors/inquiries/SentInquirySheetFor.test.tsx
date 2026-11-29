import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SentInquirySheetFor } from '@/components/vendors/inquiries/SentInquirySheetFor';
import type { useOwnInquiry } from '@/hooks/useOwnInquiry';
import messages from '@/messages/en.json';

type Own = ReturnType<typeof useOwnInquiry>;

function own(overrides: Partial<Own> = {}): Own {
    return {
        target: { kind: 'card', name: 'Lens & Light' },
        openForVendor: vi.fn(),
        openForCard: vi.fn(),
        close: vi.fn(),
        inquiry: { eventDate: '2027-06-12', phone: null, email: 'maria@example.com', note: null, sentAt: '2026-11-23T10:00:00Z' },
        isLoading: false,
        loadError: null,
        confirming: false,
        askToWithdraw: vi.fn(),
        keep: vi.fn(),
        withdraw: vi.fn(),
        withdrawError: null,
        isWithdrawing: false,
        ...overrides,
    };
}

function renderFor(value: Own) {
    render(
        <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
            <SentInquirySheetFor own={value} />
        </NextIntlClientProvider>,
    );
}

describe('SentInquirySheetFor', () => {
    afterEach(cleanup);

    it('shows nothing while no partner is picked', () => {
        renderFor(own({ target: null }));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('confirms in place of the sheet', () => {
        const value = own({ confirming: true });
        renderFor(value);
        expect(screen.getByText('Withdraw this inquiry?')).toBeInTheDocument();
        expect(screen.getByText("It's deleted from StoryWall. The email already sent can't be recalled.")).toBeInTheDocument();
        expect(screen.queryByText('maria@example.com')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
        expect(value.withdraw).toHaveBeenCalled();
    });

    it('keeps it', () => {
        const value = own({ confirming: true });
        renderFor(value);
        fireEvent.click(screen.getAllByRole('button', { name: 'Keep it' })[0]);
        expect(value.keep).toHaveBeenCalled();
        expect(value.withdraw).not.toHaveBeenCalled();
    });
});
