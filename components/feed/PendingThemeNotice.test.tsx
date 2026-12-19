import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PendingThemeNotice } from '@/components/feed/PendingThemeNotice';
import { routes } from '@/lib/routes';
import en from '@/messages/en.json';

vi.mock('next/navigation', () => ({ usePathname: () => '/events/e-1/feed' }));

afterEach(cleanup);

function setup() {
    const onDismiss = vi.fn();
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <PendingThemeNotice eventId="e-1" onDismiss={onDismiss} />
        </NextIntlClientProvider>,
    );
    return onDismiss;
}

describe('PendingThemeNotice', () => {
    it('says the theme was not applied and links to the Theme page', () => {
        setup();
        expect(screen.getByText("The theme wasn't applied.")).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Pick theme' }).getAttribute('href')).toBe(routes.events.manage('e-1', { tab: 'theme' }));
    });

    it('is forgotten when the link is followed', () => {
        const onDismiss = setup();
        fireEvent.click(screen.getByRole('link', { name: 'Pick theme' }));
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('is forgotten when closed', () => {
        const onDismiss = setup();
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onDismiss).toHaveBeenCalledTimes(1);
    });
});
