import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { type EventInfoEvent,EventInfoSection } from '@/components/feed/EventInfoSection';
import en from '@/messages/en.json';

afterEach(cleanup);

const EVENT = {
    id: 'ev-1',
    title: 'Maria & Nikos',
    schedule: { startAt: '2026-12-30T16:00:00Z', endAt: null, timezone: 'Europe/Athens' },
    location: { name: 'Rhodes', address: null },
    sessions: [],
} as unknown as EventInfoEvent;

function renderRow(placeHref: string | null, { event = EVENT, ...rest }: Partial<ComponentProps<typeof EventInfoSection>> = {}) {
    return render(
        <NextIntlClientProvider locale="en" messages={en}>
            <EventInfoSection event={event} placeHref={placeHref} {...rest} />
        </NextIntlClientProvider>,
    );
}

describe('EventInfoSection', () => {
    it('shows the date in capitals and the place', () => {
        renderRow(null);
        expect(screen.getByText('DEC 30, 2026')).toBeTruthy();
        expect(screen.getByText('Rhodes')).toBeTruthy();
    });

    it('opens Add to calendar from the date', () => {
        renderRow(null);
        fireEvent.click(screen.getByRole('button', { name: `${en.FeedPage.addToCalendar}: DEC 30, 2026` }));
        expect(screen.getByRole('dialog')).toBeTruthy();
    });

    it('links the place only when it is given a link', () => {
        renderRow('/events/ev-1/location/main');
        expect(screen.getByRole('link', { name: /Rhodes/ }).getAttribute('href')).toBe('/events/ev-1/location/main');
        cleanup();
        renderRow(null);
        expect(screen.queryByRole('link')).toBeNull();
    });

    // A small plan never asks for a date or a place.
    const NO_DATE = { ...EVENT, schedule: { ...EVENT.schedule, startAt: null } } as EventInfoEvent;
    const NOTHING = { ...NO_DATE, location: { ...EVENT.location, name: null, address: null } } as EventInfoEvent;

    it('shows only the place while the event has no date', () => {
        renderRow(null, { event: NO_DATE });
        expect(screen.getByText('Rhodes')).toBeTruthy();
        expect(screen.queryByText(/1970/)).toBeNull();
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('draws no row without a date and a place', () => {
        const { container } = renderRow(null, { event: NOTHING });
        expect(container.innerHTML).toBe('');
    });

    it('keeps the middle button without a date and a place', () => {
        renderRow(null, { event: NOTHING, middle: <button type="button">Graduates</button> });
        expect(screen.getByRole('button', { name: 'Graduates' })).toBeTruthy();
        expect(screen.queryByText(/1970/)).toBeNull();
    });

    it('keeps the buttons under the row without a date and a place', () => {
        renderRow(null, { event: NOTHING, below: <button type="button">Gifts</button> });
        expect(screen.getByRole('button', { name: 'Gifts' })).toBeTruthy();
        expect(screen.queryByText(/1970/)).toBeNull();
    });
});
