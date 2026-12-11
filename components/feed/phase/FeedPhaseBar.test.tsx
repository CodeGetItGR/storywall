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
    isFeedPage: true,
    home: { href: '/events/e-1/feed', active: true },
    playlist: { href: '/events/e-1/tools/playlist', label: 'Playlist', active: false },
    vendor: null,
    rsvp: null,
    inviteShare: { available: true, copied: false, share: mocks.share },
    context: { items: [{ key: 'manage', href: '/events/e-1/manage', icon: Settings, label: 'Dashboard' }], active: false, TriggerIcon: Settings, label: 'Event menu', open: mocks.openContext },
} as unknown as MobileTabBarItems;

function renderBar(main: FeedBar['main'], { onFeed = true, canCompose = true } = {}) {
    render(<FeedPhaseBar bar={bar(main)} items={{ ...items, isFeedPage: onFeed }} hidden={false} canCompose={canCompose} />);
}

describe('FeedPhaseBar', () => {
    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
    });

    it('draws Home, ☰, +, the next step and the account in that order', () => {
        renderBar({ step: 'rsvp', href: '/events/e-1/tools/rsvp', run: null });
        const bar = screen.getByTestId('feed-phase-bar');
        // A control's name: its label, its text, or its icon's alt.
        const names = [...bar.querySelectorAll('a, button')].map(
            (node) => node.getAttribute('aria-label') ?? (node.textContent || node.querySelector('img')?.getAttribute('alt')),
        );
        expect(names).toEqual(['MobileTabBar.items.home', 'MobileTabBar.menu', 'MobileTabBar.compose', 'FeedBar.steps.rsvp', 'MobileTabBar.openAccount']);
        expect(screen.getByRole('link', { name: 'FeedBar.steps.rsvp' }).getAttribute('href')).toBe('/events/e-1/tools/rsvp');
    });

    it('draws the next step as an icon, with no text on it', () => {
        renderBar({ step: 'rsvp', href: '/events/e-1/tools/rsvp', run: null });
        const step = screen.getByRole('link', { name: 'FeedBar.steps.rsvp' });
        expect(step.textContent).toBe('');
        expect(step.querySelector('img')?.getAttribute('src')).toBe('/icons/rsvp.png');
        expect(step.querySelector('img')?.getAttribute('alt')).toBe('FeedBar.steps.rsvp');
    });

    it.each([
        ['photo', '/icons/camera.svg'],
        ['wish', '/icons/wishbook.svg'],
    ] as const)('shows the %s step with its picture', (step, src) => {
        renderBar({ step, href: null, run: mocks.run });
        expect(screen.getByRole('button', { name: `FeedBar.steps.${step}` }).querySelector('img')?.getAttribute('src')).toBe(src);
    });

    it.each(['calendar', 'share'] as const)('shows the %s step with a line icon', (step) => {
        renderBar({ step, href: null, run: mocks.run });
        expect(screen.getByRole('button', { name: `FeedBar.steps.${step}` }).querySelector('svg')).toBeTruthy();
    });

    it('raises the + out of a slot as tall as the other items, so the bar stays slim (B1)', () => {
        renderBar(null);
        const slot = screen.getByTestId('compose-slot');
        expect(slot).toHaveClass('h-11');
        const plus = screen.getByRole('button', { name: 'MobileTabBar.compose' });
        expect(slot.contains(plus)).toBe(true);
        // The 56px circle stands on the same bottom line as the other items and pokes out above the bar, ringed in
        // the bar's colour.
        expect(screen.getByTestId('feed-phase-bar')).toHaveClass('items-end');
        expect(plus).toHaveClass('absolute', 'bottom-0', 'size-14', 'ring-4', 'ring-white');
        expect(plus.className).not.toMatch(/-top-/);
        expect(plus.className).not.toMatch(/-my-/);
    });

    it('keeps the next step in its place when the viewer cannot post', () => {
        renderBar({ step: 'share', href: null, run: mocks.run }, { canCompose: false });
        expect(screen.queryByRole('button', { name: 'MobileTabBar.compose' })).toBeNull();
        // The empty slot keeps the other items where they are.
        expect(screen.getByTestId('compose-slot')).toHaveClass('h-11', 'w-14');
        expect(screen.getByRole('button', { name: 'FeedBar.steps.share' })).toBeTruthy();
    });

    it('scrolls to the top from Home on the feed, and follows the link elsewhere', () => {
        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
        renderBar(null);
        expect(fireEvent.click(screen.getByRole('link', { name: 'MobileTabBar.items.home' }))).toBe(false);
        expect(scrollTo).toHaveBeenCalledOnce();
        cleanup();
        scrollTo.mockClear();
        renderBar(null, { onFeed: false });
        expect(fireEvent.click(screen.getByRole('link', { name: 'MobileTabBar.items.home' }))).toBe(true);
        expect(scrollTo).not.toHaveBeenCalled();
        scrollTo.mockRestore();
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
