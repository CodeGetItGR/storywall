import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';

import { RsvpReportHeader } from '@/components/manage/rsvp/RsvpReportHeader';
import type { RsvpReportHeaderDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

const HEADER: RsvpReportHeaderDto = { eventTitle: 'Anna & Nikos', eventTypeName: 'Wedding', eventDate: '2026-10-11', generatedAt: '2026-09-25T10:00:00Z' };

function renderHeader(header: Partial<RsvpReportHeaderDto>) {
    return render(
        <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
            <RsvpReportHeader header={{ ...HEADER, ...header }} reportType="STATISTICS" />
        </NextIntlClientProvider>,
    );
}

afterEach(cleanup);

describe('RsvpReportHeader', () => {
    it('shows the type and the date', () => {
        renderHeader({});
        expect(screen.getByText('Wedding · October 11, 2026')).toBeTruthy();
    });

    it('shows the type alone while the event has no date', () => {
        renderHeader({ eventDate: null });
        expect(screen.getByText('Wedding')).toBeTruthy();
        expect(screen.queryByText(/1970|Invalid/)).toBeNull();
    });

    it('has no line for them without a type and a date', () => {
        const { container } = renderHeader({ eventTypeName: null, eventDate: null });
        expect([...container.querySelectorAll('p')].map((line) => line.textContent)).toEqual([messages.ManagePage.rsvpReports.types.STATISTICS.label]);
    });
});
