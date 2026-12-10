import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Settings } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { MobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import type { FeedBar } from '@/lib/feedBar';
import type { InvitationSection } from '@/lib/invitation/sections';

import { FeedPhaseBar } from './FeedPhaseBar';

const mocks = vi.hoisted(() => ({
    openAccount: vi.fn(),
    openPostComposer: vi.fn(),
    run: vi.fn(),
    onSelectSection: vi.fn(),
    share: vi.fn(),
    openContext: vi.fn(),
}));

vi.mock('next-intl', () => ({ useTranslations: (namespace?: string) => (key: string) => (namespace ? `${namespace}.${key}` : key) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ prefetch: vi.fn(), push: vi.fn() }), usePathname: () => '/events/e-1/feed' }));
vi.mock('@/providers/AuthProvider', () => ({ useAuth: () => ({ user: { firstName: 'Maria', lastName: 'Papa', profilePictureUrl: null } }) }));
vi.mock('@/providers/AccountPanelProvider', () => ({ useAccountPanel: () => ({ open: false, openAccount: mocks.openAccount }) }));
vi.mock('@/providers/composer/ComposerContext', () => ({
    useComposer: () => ({
        openPostComposer: mocks.openPostComposer,
        openStoryCapture: vi.fn(),
        openSongComposer: vi.fn(),
        canComposePost: true,
        canComposeStory: false,
        canComposeSong: false,
    }),
}));
vi.mock('@/hooks/useFeedSectionName', () => ({ useFeedSectionName: () => ({ blockName: (section: InvitationSection) => `name.${section.type}` }) }));

const program = { id: 's-program', type: 'program' } as InvitationSection;

function bar(main: FeedBar['main']): FeedBar {
    return { eventId: 'e-1', eventType: 'WEDDING', main, sections: [program], onSelectSection: mocks.onSelectSection };
}

const items = {
    home: { href: '/events/e-1/feed', active: true },
    playlist: { href: '/events/e-1/tools/playlist', label: 'Playlist', active: false },
    vendor: null,
    rsvp: null,
    inviteShare: { available: true, copied: false, share: mocks.share },
    context: { items: [{ key: 'manage', href: '/events/e-1/manage', icon: Settings, label: 'Dashboard' }], active: false, TriggerIcon: Settings, label: 'Event menu', open: mocks.openContext },
} as unknown as MobileTabBarItems;

function renderBar(main: FeedBar['main']) {
    render(<FeedPhaseBar bar={bar(main)} items={items} hidden={false} canCompose />);
}

describe('FeedPhaseBar', () => {
    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
    });

    it('draws Home, ☰, the next step, + and the account in that order', () => {
        renderBar({ step: 'rsvp', href: '/events/e-1/tools/rsvp', run: null });
        const bar = screen.getByTestId('feed-phase-bar');
        // A control's name: its label, its text, or its icon's alt.
        const names = [...bar.querySelectorAll('a, button')].map(
            (node) => node.getAttribute('aria-label') ?? (node.textContent || node.querySelector('img')?.getAttribute('alt')),
        );
        expect(names).toEqual(['MobileTabBar.items.home', 'MobileTabBar.menu', 'FeedBar.steps.rsvp', 'MobileTabBar.compose', 'MobileTabBar.openAccount']);
        expect(screen.getByRole('link', { name: 'FeedBar.steps.rsvp' }).getAttribute('href')).toBe('/events/e-1/tools/rsvp');
    });

    it('runs a step that has no page', () => {
        renderBar({ step: 'photo', href: null, run: mocks.run });
        fireEvent.click(screen.getByRole('button', { name: 'FeedBar.steps.photo' }));
        expect(mocks.run).toHaveBeenCalledOnce();
    });

    it('keeps ☰ and + when no step is left', () => {
        renderBar(null);
        expect(screen.getByRole('button', { name: 'MobileTabBar.menu' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'MobileTabBar.compose' })).toBeTruthy();
        expect(screen.queryByText(/FeedBar\.steps/)).toBeNull();
    });

    it("opens today's compose menu from +", async () => {
        renderBar(null);
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'MobileTabBar.compose' })));
        fireEvent.click(await screen.findByText('MobileTabBar.composeMenu.post'));
        expect(mocks.openPostComposer).toHaveBeenCalledOnce();
    });

    it('lists the sections and the tab bar items in ☰, and opens a section', async () => {
        renderBar(null);
        fireEvent.click(screen.getByRole('button', { name: 'MobileTabBar.menu' }));
        const sheet = await screen.findByRole('dialog');
        expect(sheet.textContent).toContain('Playlist');
        expect(sheet.textContent).toContain('MobileTabBar.shareInvite');
        expect(sheet.textContent).toContain('Event menu');
        expect(sheet.textContent).toContain('Dashboard');
        fireEvent.click(screen.getByRole('button', { name: /name\.program/ }));
        expect(mocks.onSelectSection).toHaveBeenCalledWith(program);
    });

    it('opens ☰ on its title, so Close shows no focus ring until tabbed to', async () => {
        renderBar(null);
        fireEvent.click(screen.getByRole('button', { name: 'MobileTabBar.menu' }));
        const title = await screen.findByRole('heading', { name: 'LiteHome.tabsLabel' });
        await waitFor(() => expect(document.activeElement).toBe(title));
        fireEvent.click(screen.getByRole('button', { name: 'FeedPage.close' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('runs a tab bar action from ☰', async () => {
        renderBar(null);
        fireEvent.click(screen.getByRole('button', { name: 'MobileTabBar.menu' }));
        fireEvent.click(await screen.findByRole('button', { name: /Dashboard/ }));
        expect(mocks.openContext).toHaveBeenCalledWith('/events/e-1/manage');
    });

    it('opens the account panel', () => {
        renderBar(null);
        fireEvent.click(screen.getByRole('button', { name: 'MobileTabBar.openAccount' }));
        expect(mocks.openAccount).toHaveBeenCalledOnce();
    });
});
