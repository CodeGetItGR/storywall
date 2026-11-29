import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AskDatesButton } from '@/components/vendors/inquiries/AskDatesButton';
import messages from '@/messages/en.json';

function renderButton(sentAt: string | null, onAsk = vi.fn(), onOpenSent = vi.fn()) {
    render(
        <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
            <AskDatesButton state={{ canAsk: sentAt === null, sentAt }} onAskAction={onAsk} onOpenSentAction={onOpenSent} />
        </NextIntlClientProvider>,
    );
    return { onAsk, onOpenSent };
}

describe('AskDatesButton', () => {
    afterEach(cleanup);

    it('opens the sheet', () => {
        const { onAsk } = renderButton(null);
        fireEvent.click(screen.getByRole('button', { name: 'Ask about my date' }));
        expect(onAsk).toHaveBeenCalled();
    });

    it('shows it was sent and opens what was sent', () => {
        const { onAsk, onOpenSent } = renderButton('2026-11-23T10:00:00Z');
        fireEvent.click(screen.getByRole('button', { name: 'Already sent' }));
        expect(onOpenSent).toHaveBeenCalled();
        expect(onAsk).not.toHaveBeenCalled();
    });
});
