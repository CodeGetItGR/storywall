import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GuestChoicesList } from '@/components/manage/invitations/GuestChoicesList';
import type { GuestChoiceRow } from '@/lib/invitationsQr';
import messages from '@/messages/en.json';

vi.mock('@/components/ui/AppLink', () => ({
    AppLink: ({ href, className, children }: { href: string; className?: string; children: ReactNode }) => (
        <a href={href} className={className}>
            {children}
        </a>
    ),
}));

const EDIT_HREF = '/events/evt-story/feed?edit=blocks';

function renderList(rows: GuestChoiceRow[], invitationEditHref: string | null) {
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <GuestChoicesList rows={rows} invitationEditHref={invitationEditHref} />
        </NextIntlClientProvider>,
    );
}

afterEach(cleanup);

describe('GuestChoicesList', () => {
    it('lists every choice, with Edit on the invitation only', () => {
        renderList(['join', 'invitation', 'upload', 'wish'], EDIT_HREF);

        expect(screen.getByRole('heading', { name: messages.ManagePage.invitationsQr.guestsSee })).toBeInTheDocument();
        expect(screen.getByText(messages.QrCodePage.choices.join)).toBeInTheDocument();
        expect(screen.getByText(messages.QrCodePage.choices.eventHint)).toBeInTheDocument();
        expect(screen.getByText(messages.QrCodePage.choices.invitation)).toBeInTheDocument();
        expect(screen.getByText(messages.QrCodePage.guestCode.uploadButton)).toBeInTheDocument();
        expect(screen.getByText(messages.QrCodePage.guestCode.wishButton)).toBeInTheDocument();
        expect(screen.getAllByRole('listitem')).toHaveLength(4);
        expect(screen.getAllByRole('link')).toHaveLength(1);
        expect(screen.getByRole('link', { name: messages.ManagePage.invitation.edit })).toHaveAttribute('href', EDIT_HREF);
    });

    it("keeps the invitation row without Edit for someone who can't edit it", () => {
        renderList(['join', 'invitation'], null);

        expect(screen.getByText(messages.QrCodePage.choices.invitation)).toBeInTheDocument();
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('shows only joining when that is all the code offers', () => {
        renderList(['join'], EDIT_HREF);

        expect(screen.getAllByRole('listitem')).toHaveLength(1);
        expect(screen.queryByRole('link')).toBeNull();
    });
});
