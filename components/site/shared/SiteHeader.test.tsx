import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SiteHeader } from '@/components/site/shared/SiteHeader';
import type { Locale } from '@/i18n/config';
import type { SitePageKey } from '@/lib/site/links';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const state = vi.hoisted(() => ({ pathname: '/el', user: null as { role: string; firstName: string } | null, push: vi.fn(), refresh: vi.fn() }));

vi.mock('next/navigation', () => ({
    usePathname: () => state.pathname,
    useRouter: () => ({ push: state.push, refresh: state.refresh }),
}));
vi.mock('@/hooks/useAuth', () => ({
    useAuth: () => ({ user: state.user, isAuthenticated: state.user !== null, isBootstrapping: false }),
}));

function mount(page: SitePageKey, locale: Locale, pathname: string) {
    state.pathname = pathname;
    return render(
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en}>
            <SiteHeader packagesHref="#paketa" page={page} />
            <p>outside</p>
        </NextIntlClientProvider>,
    );
}

const burger = () => screen.getByRole('button', { name: 'Μενού' });
// The computer's menu comes first; without CSS the phone's shows too.
const desktopNav = (name: string) => screen.getAllByRole('navigation', { name })[0];
const phoneMenu = () => document.getElementById('landing-mobile-menu') as HTMLElement;

afterEach(() => {
    cleanup();
    state.user = null;
    state.push.mockReset();
    document.cookie = 'NEXT_LOCALE=; max-age=0; path=/';
});

describe('SiteHeader', () => {
    it('links its sections, sign-in, create and the other language', () => {
        mount('home', 'el', '/el');
        const nav = within(desktopNav('Κύριο μενού'));
        expect(nav.getByRole('link', { name: 'Προϊόντα' })).toHaveAttribute('href', '#products');
        expect(nav.getByRole('link', { name: 'Πακέτα & τιμές' })).toHaveAttribute('href', '#paketa');
        expect(nav.getByRole('link', { name: 'Σύνδεση' })).toHaveAttribute('href', '/login');
        expect(nav.getByRole('link', { name: 'Ξεκίνα τώρα' })).toHaveAttribute('href', '/events/new');
        expect(nav.getByRole('link', { name: 'EN' })).toHaveAttribute('href', '/');
        expect(nav.queryByText('Blog')).toBeNull();
    });

    it('opens the home sections and the twin page from a product page', () => {
        mount('qr', 'en', '/qr-photo-sharing');
        const nav = within(desktopNav('Main menu'));
        expect(nav.getByRole('link', { name: 'Occasions' })).toHaveAttribute('href', '/#occasions');
        expect(nav.getByRole('link', { name: 'EL' })).toHaveAttribute('href', '/el/qr-photo-upload');
        expect(screen.getByRole('link', { name: 'StoryWall home' })).toHaveAttribute('href', '/');
    });

    it('has no link without a destination', () => {
        mount('home', 'el', '/el');
        fireEvent.click(burger());
        fireEvent.click(within(phoneMenu()).getByRole('button', { name: 'Προϊόντα' }));
        for (const link of document.querySelectorAll('a')) expect(link.getAttribute('href')).not.toMatch(/^#?$/);
    });

    it('switches language in place and remembers it', () => {
        mount('home', 'el', '/el');
        fireEvent.click(within(desktopNav('Κύριο μενού')).getByRole('link', { name: 'EN' }));
        expect(state.push).toHaveBeenCalledWith('/');
        expect(document.cookie).toContain('=en');
    });

    it('leaves a new-tab click on the language to the browser', () => {
        mount('home', 'el', '/el');
        fireEvent.click(within(desktopNav('Κύριο μενού')).getByRole('link', { name: 'EN' }), { ctrlKey: true });
        expect(state.push).not.toHaveBeenCalled();
    });

    it('shows the account instead of sign-in to a signed-in visitor', () => {
        state.user = { role: 'USER', firstName: 'Μαρία' };
        mount('home', 'el', '/el');
        expect(screen.queryByRole('link', { name: 'Σύνδεση' })).toBeNull();
        expect(screen.getAllByText('Μαρία').length).toBeGreaterThan(0);
    });

    it('has no create button for an admin', () => {
        state.user = { role: 'ADMIN', firstName: 'Μαρία' };
        mount('home', 'el', '/el');
        expect(screen.queryByRole('link', { name: 'Ξεκίνα τώρα' })).toBeNull();
    });
});

describe('SiteHeader phone menu', () => {
    it('gives the account the same row as the other links, and closes on it', () => {
        state.user = { role: 'USER', firstName: 'Μαρία' };
        mount('home', 'el', '/el');
        fireEvent.click(burger());
        const account = within(phoneMenu()).getByText('Μαρία').closest('a') as HTMLElement;
        expect(account).toHaveClass('border-b', 'py-3.25');
        fireEvent.click(account);
        expect(phoneMenu()).not.toHaveClass('flex');
    });

    it('opens with focus inside and closes on Escape, back to its button', () => {
        mount('home', 'el', '/el');
        expect(phoneMenu()).not.toHaveClass('flex');
        fireEvent.click(burger());
        expect(phoneMenu()).toHaveClass('flex');
        expect(burger()).toHaveAttribute('aria-expanded', 'true');
        expect(phoneMenu()).toContainElement(document.activeElement as HTMLElement);
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(phoneMenu()).not.toHaveClass('flex');
        expect(burger()).toHaveFocus();
    });

    it('closes on a link and on a tap outside', () => {
        mount('home', 'el', '/el');
        fireEvent.click(burger());
        fireEvent.click(within(phoneMenu()).getByRole('link', { name: 'Περιστάσεις' }));
        expect(phoneMenu()).not.toHaveClass('flex');
        fireEvent.click(burger());
        fireEvent.pointerDown(screen.getByText('outside'));
        expect(phoneMenu()).not.toHaveClass('flex');
    });

    it('lists the product pages that are live under Products', () => {
        mount('home', 'el', '/el');
        fireEvent.click(burger());
        const toggle = within(phoneMenu()).getByRole('button', { name: 'Προϊόντα' });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        fireEvent.click(toggle);
        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        const menu = within(phoneMenu());
        expect(menu.getByRole('link', { name: 'Ηλεκτρονικό προσκλητήριο' })).toHaveAttribute('href', '/el/ilektroniko-prosklitirio');
        expect(menu.getByRole('link', { name: 'QR Photo Upload' })).toHaveAttribute('href', '/el/qr-photo-upload');
        expect(menu.queryByText('Ψηφιακό ευχολόγιο')).toBeNull();
    });
});
