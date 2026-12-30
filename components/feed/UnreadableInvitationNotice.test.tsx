import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { UnreadableInvitationNotice } from '@/components/feed/UnreadableInvitationNotice';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

afterEach(cleanup);

function setup(locale: 'el' | 'en') {
    const onRefresh = vi.fn();
    render(
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en}>
            <UnreadableInvitationNotice onRefresh={onRefresh} />
        </NextIntlClientProvider>,
    );
    return onRefresh;
}

describe('UnreadableInvitationNotice', () => {
    it('says why the invitation is missing, and Refresh loads the page again', () => {
        const onRefresh = setup('en');
        expect(screen.getByRole('status').textContent).toContain(
            'Your invitation was saved with a newer version of StoryWall. Refresh the page to see it.',
        );
        fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
        expect(onRefresh).toHaveBeenCalledOnce();
    });

    it('says it in Greek', () => {
        setup('el');
        expect(screen.getByRole('status').textContent).toContain(
            'Η πρόσκλησή σας αποθηκεύτηκε με νεότερη έκδοση του StoryWall. Ανανεώστε τη σελίδα για να τη δείτε.',
        );
        expect(screen.getByRole('button', { name: 'Ανανέωση' })).toBeTruthy();
    });
});
