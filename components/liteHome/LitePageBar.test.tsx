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
}));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/' }));
vi.mock('@/hooks/useQrLinks', () => ({ useEventQrLinks: () => ({ data: mocks.qrLinks }) }));
vi.mock('@/hooks/useLiteDownload', () => ({ useLiteDownload: () => mocks.download }));
vi.mock('@/hooks/usePlanUpgradeHref', () => ({ usePlanUpgradeHref: () => '/events/e1/manage?tab=plan' }));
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

function items(pathname: string, isHost = true): MobileTabBarItems {
    return {
        pathname,
        isHost,
        home: { href: '/events/e1/tools/wishbook', active: true },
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

describe('LitePageBar', () => {
    it('shows the account, its page, the QR code in the centre and Share on a one-page plan', () => {
        mocks.qrLinks = [guestLink];
        render(<LitePageBar event={event(['wishbook'])} items={items('/events/e1/tools/wishbook')} hidden={false} />);
        const slots = [...bar().children].map(
            (el) =>
                el.getAttribute('aria-label') ??
                el.querySelector('[aria-label], img')?.getAttribute('aria-label') ??
                el.querySelector('img')?.getAttribute('alt'),
        );
        expect(slots).toEqual(['openAccount', 'wishbook', 'actions.qr', 'actions.share', 'menu']);
        expect(within(bar()).queryByAltText('items.home')).toBeNull();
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

    it("puts the Bundle's pages either side of the QR code, the current one marked", () => {
        mocks.qrLinks = [guestLink];
        render(<LitePageBar event={event(['gallery', 'wishbook'])} items={items('/events/e1/tools/gallery')} hidden={false} />);
        expect(within(bar()).queryByAltText('items.home')).toBeNull();
        expect(within(bar()).getByAltText('gallery').closest('a')).toHaveAttribute('aria-current', 'page');
        expect(within(bar()).getByAltText('wishbook').closest('a')).toHaveAttribute('href', '/events/e1/tools/wishbook');
        expect(within(bar()).queryByRole('button', { name: 'actions.share' })).toBeNull();
        const slots = [...bar().children].map(
            (el) =>
                el.getAttribute('aria-label') ??
                el.querySelector('[aria-label]')?.getAttribute('aria-label') ??
                el.querySelector('img')?.getAttribute('alt'),
        );
        expect(slots).toEqual(['openAccount', 'gallery', 'actions.qr', 'wishbook', 'menu']);
    });

    it('sends the QR button to the QR settings and hides Share while the guest code is off', () => {
        mocks.qrLinks = [{ ...guestLink, status: 'EXPIRED' }];
        render(<LitePageBar event={event(['wishbook'])} items={items('/events/e1/tools/wishbook')} hidden={false} />);
        expect(within(bar()).getByRole('link', { name: 'actions.qr' })).toHaveAttribute('href', '/events/e1/manage/qr');
        expect(within(bar()).queryByRole('button', { name: 'actions.share' })).toBeNull();
    });

    it('shows the one ☰ row in place of ☰', () => {
        mocks.qrLinks = [guestLink];
        render(<LitePageBar event={event(['wishbook'])} items={items('/events/e1/tools/wishbook', false)} hidden={false} />);
        expect(within(bar()).queryByRole('button', { name: 'menu' })).toBeNull();
        expect(within(bar()).getByRole('button', { name: 'Dashboard' })).toBeInTheDocument();
    });

    it('lists the actions and the Event menu in ☰, without RSVP or the lite pages', () => {
        mocks.qrLinks = [guestLink];
        mocks.download = vi.fn();
        render(<LitePageBar event={event(['gallery', 'wishbook'])} items={items('/events/e1/tools/gallery')} hidden={false} />);
        fireEvent.click(within(bar()).getByRole('button', { name: 'menu' }));
        const sheet = screen.getByRole('dialog');
        const labels = within(sheet)
            .getAllByRole('listitem')
            .map((row) => row.textContent);
        expect(labels).toEqual(['actions.download', 'actions.share', 'actions.upgrade', 'Dashboard']);
        expect(within(sheet).queryByText(/rsvp/i)).toBeNull();
    });
});
