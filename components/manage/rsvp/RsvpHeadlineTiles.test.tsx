import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';

import { RsvpHeadlineTiles } from '@/components/manage/rsvp/RsvpHeadlineTiles';
import messages from '@/messages/en.json';

afterEach(cleanup);

const t = messages.ManagePage.rsvpStats;
const totals = { responses: 96, people: 168, adults: 142, children: 26 };

function renderTiles(props: Parameters<typeof RsvpHeadlineTiles>[0]) {
    return render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <RsvpHeadlineTiles {...props} />
        </NextIntlClientProvider>,
    );
}

describe('RsvpHeadlineTiles', () => {
    it('shows the four numbers with today’s labels', () => {
        renderTiles({ totals, isLoading: false });
        for (const [label, value] of [
            [t.responses, '96'],
            [t.totalPeople, '168'],
            [t.adults, '142'],
            [t.kids, '26'],
        ]) {
            expect(screen.getByText(label).nextElementSibling?.textContent).toBe(value);
        }
    });

    it('shows a skeleton while loading', () => {
        const { container } = renderTiles({ totals: null, isLoading: true });
        expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy();
    });

    it('shows nothing without numbers', () => {
        const { container } = renderTiles({ totals: null, isLoading: false });
        expect(container).toBeEmptyDOMElement();
    });

    it('says how many times the invitation was opened, even none, and nothing without an invitation', () => {
        renderTiles({ totals, isLoading: false, invitationOpens: 24 });
        expect(screen.getByText('Invitation opens: 24')).toBeTruthy();
        cleanup();
        renderTiles({ totals, isLoading: false, invitationOpens: 0 });
        expect(screen.getByText('Invitation opens: 0')).toBeTruthy();
        cleanup();
        renderTiles({ totals, isLoading: false, invitationOpens: null });
        expect(screen.queryByText(/Invitation opens/)).toBeNull();
    });
});
