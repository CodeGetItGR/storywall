import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DraftInvitationBar } from '@/components/feed/draft/DraftInvitationBar';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

// The bar measures itself, which jsdom can't.
vi.stubGlobal(
    'ResizeObserver',
    class {
        observe() {}
        unobserve() {}
        disconnect() {}
    },
);

function renderBar(locale: 'el' | 'en', onEdit: (() => void) | null = vi.fn()) {
    return render(
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en} timeZone="Europe/Athens">
            <DraftInvitationBar eventId="e-1" span={null} onEdit={onEdit} />
        </NextIntlClientProvider>,
    );
}

afterEach(cleanup);

describe('DraftInvitationBar', () => {
    it.each([
        ['el', 'Δεν έχει δημοσιευτεί ακόμη', 'Τη βλέπετε μόνο εσείς.', 'Πληρωμή και δημοσίευση'],
        ['en', 'Not published yet', 'Only you can see it.', 'Pay and publish'],
    ] as const)('says the invitation is not published, and leads to paying (%s)', (locale, title, body, action) => {
        renderBar(locale);
        expect(screen.getByText(title)).toBeTruthy();
        expect(screen.getByText(body)).toBeTruthy();
        expect(screen.getByRole('link', { name: action }).getAttribute('href')).toBe('/events/e-1/manage');
    });

    it('starts editing from its pencil, which only shows to a host who can edit', () => {
        const onEdit = vi.fn();
        const { unmount } = renderBar('en', onEdit);
        fireEvent.click(screen.getByRole('button', { name: en.FeedEditor.edit }));
        expect(onEdit).toHaveBeenCalledTimes(1);
        unmount();
        renderBar('en', null);
        expect(screen.queryByRole('button', { name: en.FeedEditor.edit })).toBeNull();
    });

    it('leads back to the events on a phone, whose page has no other menu', () => {
        renderBar('en');
        expect(screen.getByRole('link', { name: en.ManagePage.draft.backToEvents }).getAttribute('href')).toBe('/home');
    });
});
