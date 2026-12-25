import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';

import { QrStatsSheet } from '@/components/manage/invitations/QrStatsSheet';
import type { QrLinkResponseDto, QrLinkStatsDto } from '@/lib/api/types';
import elMessages from '@/messages/el.json';
import enMessages from '@/messages/en.json';

afterEach(cleanup);

const qrLink = { id: 'q1', label: 'Table cards', labelKey: null } as QrLinkResponseDto;

const stats: QrLinkStatsDto = {
    qrLinkId: 'q1',
    label: null,
    labelKey: null,
    targetType: 'EVENT_JOIN',
    status: 'ACTIVE',
    joinCount: 42,
    maxGuests: 100,
    remainingSlots: 58,
    lastJoinedAt: '2026-11-13T12:00:00Z',
    uploadCount: 17,
};

const close = () => undefined;

function renderSheet(locale: 'en' | 'el', overrides: Partial<QrLinkStatsDto> = {}) {
    render(
        <NextIntlClientProvider locale={locale} messages={locale === 'en' ? enMessages : elMessages} timeZone="UTC">
            <QrStatsSheet qrLink={qrLink} stats={{ ...stats, ...overrides }} open onCloseAction={close} />
        </NextIntlClientProvider>,
    );
}

describe('QrStatsSheet', () => {
    // KAN-249: the row read "Last joined · Last joined Nov 13, 2026".
    it('says "Last joined" once, with the date as the value', () => {
        renderSheet('en');
        expect(screen.getAllByText(/Last joined/)).toHaveLength(1);
        expect(screen.getByText('Last joined').nextSibling).toHaveTextContent(/^Nov 13, 2026$/);
    });

    it('says it once in Greek too', () => {
        renderSheet('el');
        expect(screen.getAllByText(/Τελευταία συμμετοχή/)).toHaveLength(1);
        expect(screen.getByText('Τελευταία συμμετοχή').nextSibling).toHaveTextContent(/2026$/);
    });

    it('says nobody has joined yet when no one has', () => {
        renderSheet('en', { lastJoinedAt: null });
        expect(screen.getByText('Last joined').nextSibling).toHaveTextContent('No guests have joined through this code yet.');
    });
});
