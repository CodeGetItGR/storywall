import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BusinessPageBar } from './BusinessPageBar';

vi.mock('next-intl', () => ({ useTranslations: (namespace?: string) => (key: string) => (namespace ? `${namespace}.${key}` : key) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch: vi.fn(), push: vi.fn() }), usePathname: () => '/business' }));
vi.mock('@/providers/AuthProvider', () => ({ useAuth: () => ({ user: { firstName: 'Maria', lastName: 'Papa', profilePictureUrl: null } }) }));
vi.mock('@/providers/AccountPanelProvider', () => ({ useAccountPanel: () => ({ open: false, openAccount: vi.fn() }) }));
vi.mock('@/hooks/useFeedSectionName', () => ({ useFeedSectionName: () => ({ blockName: () => '' }) }));

// The business page's sections, as the page draws them.
function drawPage(ids: string[]) {
    for (const id of ids) {
        const element = document.createElement('h2');
        element.id = id;
        element.scrollIntoView = vi.fn();
        document.body.appendChild(element);
    }
}

describe('BusinessPageBar', () => {
    afterEach(() => {
        cleanup();
        document.body.innerHTML = '';
    });

    it('shows ☰, Home in the middle and the account, with Home back to the event', () => {
        render(<BusinessPageBar homeHref="/events/e-1/feed" eventType="WEDDING" hidden={false} />);
        const bar = screen.getByTestId('business-page-bar');
        const names = Array.from(bar.querySelectorAll('a, button')).map((element) => element.getAttribute('aria-label'));
        expect(names).toEqual(['MobileTabBar.menu', 'MobileTabBar.items.home', 'MobileTabBar.openAccount']);
        expect(within(bar).getByRole('link', { name: 'MobileTabBar.items.home' }).getAttribute('href')).toBe('/events/e-1/feed');
    });

    it("lists the page's sections in ☰ under their headings, and jumps to one", () => {
        drawPage(['business-events-title', 'business-services-title', 'business-contact']);
        render(<BusinessPageBar homeHref="/events/e-1/feed" eventType="WEDDING" hidden={false} />);
        fireEvent.click(screen.getByRole('button', { name: 'MobileTabBar.menu' }));
        const rows = screen.getAllByRole('button').map((button) => button.textContent);
        expect(rows).toEqual(expect.arrayContaining(['BusinessPage.events.title', 'BusinessPage.services.title', 'BusinessPage.contact.title']));
        expect(rows).not.toContain('BusinessPage.inEvent.title');
        fireEvent.click(screen.getByRole('button', { name: 'BusinessPage.services.title' }));
        expect(document.getElementById('business-services-title')?.scrollIntoView).toHaveBeenCalled();
    });
});
