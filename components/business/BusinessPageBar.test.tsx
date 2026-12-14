import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { publishBusinessSections } from '@/lib/businessSections';

import { BusinessPageBar } from './BusinessPageBar';

vi.mock('next-intl', () => ({ useTranslations: (namespace?: string) => (key: string) => (namespace ? `${namespace}.${key}` : key) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch: vi.fn(), push: vi.fn() }), usePathname: () => '/business' }));
vi.mock('@/providers/AuthProvider', () => ({ useAuth: () => ({ user: { firstName: 'Maria', lastName: 'Papa', profilePictureUrl: null } }) }));
vi.mock('@/providers/AccountPanelProvider', () => ({ useAccountPanel: () => ({ open: false, openAccount: vi.fn() }) }));

const renderBar = () => render(<BusinessPageBar homeHref="/events/e-1/feed" hidden={false} />);
const barButtons = () =>
    Array.from(screen.getByTestId('business-page-bar').querySelectorAll('a, button')).map((element) => element.getAttribute('aria-label'));

describe('BusinessPageBar', () => {
    afterEach(() => {
        cleanup();
        act(() => publishBusinessSections([]));
        document.body.innerHTML = '';
    });

    it('shows Your events · Your services · Home in the middle · Contact · the account, with Home back to the event', () => {
        act(() => publishBusinessSections(['events', 'services', 'contact']));
        renderBar();
        expect(barButtons()).toEqual([
            'BusinessPage.events.title',
            'BusinessPage.services.title',
            'MobileTabBar.items.home',
            'BusinessPage.contact.title',
            'MobileTabBar.openAccount',
        ]);
        expect(screen.getByRole('link', { name: 'MobileTabBar.items.home' }).getAttribute('href')).toBe('/events/e-1/feed');
    });

    it('keeps only Home and the account while the page has no sections, and adds them once drawn', () => {
        renderBar();
        expect(barButtons()).toEqual(['MobileTabBar.items.home', 'MobileTabBar.openAccount']);
        act(() => publishBusinessSections(['events', 'services', 'contact']));
        expect(barButtons()).toHaveLength(5);
    });

    it('scrolls to a section from its icon', () => {
        const heading = document.createElement('h2');
        heading.id = 'business-services-title';
        heading.scrollIntoView = vi.fn();
        document.body.appendChild(heading);
        act(() => publishBusinessSections(['events', 'services', 'contact']));
        renderBar();
        fireEvent.click(screen.getByRole('button', { name: 'BusinessPage.services.title' }));
        expect(heading.scrollIntoView).toHaveBeenCalled();
    });
});
