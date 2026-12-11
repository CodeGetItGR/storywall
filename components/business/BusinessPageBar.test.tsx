import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { publishBusinessSections } from '@/lib/businessSections';

import { BusinessPageBar } from './BusinessPageBar';

vi.mock('next-intl', () => ({ useTranslations: (namespace?: string) => (key: string) => (namespace ? `${namespace}.${key}` : key) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch: vi.fn(), push: vi.fn() }), usePathname: () => '/business' }));
vi.mock('@/providers/AuthProvider', () => ({ useAuth: () => ({ user: { firstName: 'Maria', lastName: 'Papa', profilePictureUrl: null } }) }));
vi.mock('@/providers/AccountPanelProvider', () => ({ useAccountPanel: () => ({ open: false, openAccount: vi.fn() }) }));
vi.mock('@/hooks/useFeedSectionName', () => ({ useFeedSectionName: () => ({ blockName: () => '' }) }));

const renderBar = () => render(<BusinessPageBar homeHref="/events/e-1/feed" eventType="WEDDING" hidden={false} />);
const barButtons = () =>
    Array.from(screen.getByTestId('business-page-bar').querySelectorAll('a, button')).map((element) => element.getAttribute('aria-label'));

describe('BusinessPageBar', () => {
    afterEach(() => {
        cleanup();
        act(() => publishBusinessSections([]));
        document.body.innerHTML = '';
    });

    it('shows ☰, Home in the middle and the account, with Home back to the event', () => {
        act(() => publishBusinessSections(['events', 'services', 'contact']));
        renderBar();
        expect(barButtons()).toEqual(['MobileTabBar.menu', 'MobileTabBar.items.home', 'MobileTabBar.openAccount']);
        expect(screen.getByRole('link', { name: 'MobileTabBar.items.home' }).getAttribute('href')).toBe('/events/e-1/feed');
    });

    it('hides ☰ while the page has no sections, and brings it back when they are drawn', () => {
        renderBar();
        expect(barButtons()).toEqual(['MobileTabBar.items.home', 'MobileTabBar.openAccount']);
        act(() => publishBusinessSections(['events', 'services', 'contact']));
        expect(barButtons()).toEqual(['MobileTabBar.menu', 'MobileTabBar.items.home', 'MobileTabBar.openAccount']);
    });

    it("lists the page's sections in ☰ under their headings, and jumps to one", () => {
        const heading = document.createElement('h2');
        heading.id = 'business-services-title';
        heading.scrollIntoView = vi.fn();
        document.body.appendChild(heading);
        act(() => publishBusinessSections(['events', 'services', 'contact']));
        renderBar();
        fireEvent.click(screen.getByRole('button', { name: 'MobileTabBar.menu' }));
        const rows = screen.getAllByRole('button').map((button) => button.textContent);
        expect(rows).toEqual(expect.arrayContaining(['BusinessPage.events.title', 'BusinessPage.services.title', 'BusinessPage.contact.title']));
        expect(rows).not.toContain('BusinessPage.inEvent.title');
        fireEvent.click(screen.getByRole('button', { name: 'BusinessPage.services.title' }));
        expect(heading.scrollIntoView).toHaveBeenCalled();
    });
});
