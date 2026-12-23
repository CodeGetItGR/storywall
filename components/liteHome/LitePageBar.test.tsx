import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LitePageBar } from '@/components/liteHome/LitePageBar';
import type { MobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import type { EventDetailResponseDto, QrLinkResponseDto } from '@/lib/api/types';

const mocks = vi.hoisted(() => ({
    qrLinks: [] as unknown[],
    download: null as (() => void) | null,
    share: vi.fn(),
    copied: false,
    upgradeHref: '/events/e1/manage?tab=plan' as string | null,
}));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/' }));
vi.mock('@/hooks/useQrLinks', () => ({ useEventQrLinks: () => ({ data: mocks.qrLinks }) }));
vi.mock('@/hooks/useLiteDownload', () => ({ useLiteDownload: () => mocks.download }));
vi.mock('@/hooks/usePlanUpgradeHref', () => ({ usePlanUpgradeHref: () => mocks.upgradeHref }));
vi.mock('@/hooks/useGuestCodeShare', () => ({ useGuestCodeShare: () => ({ copied: mocks.copied, share: mocks.share }) }));
vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => (key: string) => ({ name: key, description: '' }) }));
vi.mock('@/providers/AuthProvider', () => ({ useAuth: () => ({ user: { firstName: 'Anna', lastName: 'K', profilePictureUrl: null } }) }));
vi.mock('@/providers/AccountPanelProvider', () => ({ useAccountPanel: () => ({ open: false, openAccount: vi.fn() }) }));
vi.mock('@/components/liteHome/GuestCodeSheet', () => ({
    GuestCodeSheet: ({ open }: { open: boolean }) => (open ? <div data-testid="guest-code-sheet" /> : null),
}));

afterEach(() => {
    cleanup();
    mocks.qrLinks = [];
    mocks.download = null;
    mocks.copied = false;
    mocks.upgradeHref = '/events/e1/manage?tab=plan';
});

const guestLink = { id: 'q1', targetType: 'GUEST', status: 'ACTIVE', publicUrl: 'https://storywall.gr/q/abc' } as QrLinkResponseDto;

function event(pages: string[]): EventDetailResponseDto {
    return {
        id: 'e1',
        title: 'Anna & Nick',
        eventType: 'WEDDING',
        modules: pages.map((moduleKey) => ({ moduleKey, isEnabled: true, isAvailable: true })),
    } as unknown as EventDetailResponseDto;
}

function items(pathname: string, homeHref = pathname): MobileTabBarItems {
    return {
        pathname,
        isHost: true,
        home: { href: homeHref, active: pathname === homeHref },
        context: {
            items: [
                { key: 'manage', href: '/events/e1/manage', icon: () => null, label: 'Dashboard' },
                { key: 'wishbook', href: '/events/e1/tools/wishbook', icon: () => null, label: 'Wishbook' },
            ],
            label: 'eventMenu',
            open: vi.fn(),
        },
    } as unknown as MobileTabBarItems;
}

const bar = () => screen.getByTestId('lite-page-bar');

const slotNames = () =>
    [...bar().children].map(
        (el) => el.getAttribute('aria-label') ?? el.querySelector('[aria-label]')?.getAttribute('aria-label') ?? el.querySelector('img')?.getAttribute('alt'),
    );

describe('LitePageBar', () => {
    it('shows the StoryWall logo, the QR code, Home in the centre, Share and the account on a one-page plan', () => {
        mocks.qrLinks = [guestLink];
        render(<LitePageBar event={event(['wishbook'])} items={items('/events/e1/tools/wishbook')} hidden={false} />);
        expect(slotNames()).toEqual(['actions.upgrade', 'actions.qr', 'items.home', 'actions.share', 'openAccount']);
        const home = within(bar()).getByRole('link', { name: 'items.home' });
        expect(home).toHaveAttribute('href', '/events/e1/tools/wishbook');
        expect(home).toHaveAttribute('aria-current', 'page');
        expect(within(bar()).getByAltText('actions.upgrade').closest('a')).toHaveAttribute('href', '/events/e1/manage?tab=plan');
        expect(within(bar()).queryByRole('button', { name: 'menu' })).toBeNull();
        fireEvent.click(within(bar()).getByRole('button', { name: 'actions.share' }));
        expect(mocks.share).toHaveBeenCalled();
        fireEvent.click(within(bar()).getByRole('button', { name: 'actions.qr' }));
        expect(screen.getByTestId('guest-code-sheet')).toBeInTheDocument();
    });

    it('shows the copied label after sharing', () => {
        mocks.qrLinks = [guestLink];
        mocks.copied = true;
        render(<LitePageBar event={event(['wishbook'])} items={items('/events/e1/tools/wishbook')} hidden={false} />);
        expect(within(bar()).getByRole('button', { name: 'shareCopied' })).toBeInTheDocument();
    });

    it("opens the Bundle's gallery from Home and keeps its wishbook beside it, the current one marked", () => {
        mocks.qrLinks = [guestLink];
        render(<LitePageBar event={event(['gallery', 'wishbook'])} items={items('/events/e1/tools/gallery')} hidden={false} />);
        expect(slotNames()).toEqual(['actions.upgrade', 'actions.qr', 'items.home', 'wishbook', 'openAccount']);
        expect(within(bar()).getByRole('link', { name: 'items.home' })).toHaveAttribute('href', '/events/e1/tools/gallery');
        expect(within(bar()).getByRole('link', { name: 'items.home' })).toHaveAttribute('aria-current', 'page');
        expect(within(bar()).getByAltText('wishbook').closest('a')).toHaveAttribute('href', '/events/e1/tools/wishbook');
        cleanup();
        render(<LitePageBar event={event(['gallery', 'wishbook'])} items={items('/events/e1/tools/wishbook', '/events/e1/tools/gallery')} hidden={false} />);
        expect(within(bar()).getByRole('link', { name: 'items.home' })).not.toHaveAttribute('aria-current');
        expect(within(bar()).getByAltText('wishbook').closest('a')).toHaveAttribute('aria-current', 'page');
    });

    it('sends the QR button to the QR settings and hides Share while the guest code is off', () => {
        mocks.qrLinks = [{ ...guestLink, status: 'EXPIRED' }];
        render(<LitePageBar event={event(['wishbook'])} items={items('/events/e1/tools/wishbook')} hidden={false} />);
        expect(within(bar()).getByRole('link', { name: 'actions.qr' })).toHaveAttribute('href', '/events/e1/manage/qr');
        expect(within(bar()).queryByRole('button', { name: 'actions.share' })).toBeNull();
    });

    it('shows the one ☰ row in place of ☰, never the dashboard', () => {
        mocks.qrLinks = [guestLink];
        mocks.upgradeHref = null;
        mocks.download = vi.fn();
        render(<LitePageBar event={event(['wishbook'])} items={items('/events/e1/tools/wishbook')} hidden={false} />);
        expect(within(bar()).queryByRole('button', { name: 'menu' })).toBeNull();
        expect(slotNames()).toEqual(['actions.share', 'actions.qr', 'items.home', 'actions.download', 'openAccount']);
        expect(screen.queryByText('Dashboard')).toBeNull();
    });

    it('lists Download and Share in ☰ for a Bundle host who cannot upgrade, without RSVP, the lite pages or the dashboard', () => {
        mocks.qrLinks = [guestLink];
        mocks.download = vi.fn();
        mocks.upgradeHref = null;
        render(<LitePageBar event={event(['gallery', 'wishbook'])} items={items('/events/e1/tools/gallery')} hidden={false} />);
        expect(slotNames()).toEqual(['wishbook', 'actions.qr', 'items.home', 'menu', 'openAccount']);
        fireEvent.click(within(bar()).getByRole('button', { name: 'menu' }));
        const sheet = screen.getByRole('dialog');
        const labels = within(sheet)
            .getAllByRole('listitem')
            .map((row) => row.textContent);
        expect(labels).toEqual(['actions.download', 'actions.share']);
        expect(within(sheet).queryByText(/rsvp/i)).toBeNull();
    });
});
