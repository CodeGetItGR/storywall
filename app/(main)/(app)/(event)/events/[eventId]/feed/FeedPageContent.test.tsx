import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { type ReactNode, Suspense } from 'react';
import { afterEach, beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';

import { eventKeys } from '@/hooks/useEvent';
import { useFeedBar } from '@/hooks/useFeedBar';
import { MD_MEDIA_QUERY } from '@/hooks/useMediaQuery';
import type { EventDetailResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { feedBarSnapshot } from '@/lib/feedBar';
import { isFeedClear } from '@/lib/feedClearStore';
import { defaultFeedLayout, feedLayoutKeys } from '@/lib/feedLayout';
import { saveFeedModePick } from '@/lib/feedModeStore';
import { feedPageThemeFor, feedPageThemeSnapshot, publishFeedPageTheme } from '@/lib/feedPageTheme';
import { createFeedModeSection } from '@/lib/feedSections';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { EDITOR_TOUR_DELAY_MS } from '@/lib/invitation/editorTour';
import { createSection } from '@/lib/invitation/newSection';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { OpeningComponent } from '@/lib/openings/opening';
import { OPENINGS } from '@/lib/openings/registry';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

import { FeedPageContent } from './FeedPageContent';
import { FeedPageProvider } from './FeedPageContext';

const rsvpVisible = vi.hoisted(() => ({ value: false }));
const api = vi.hoisted(() => ({ put: vi.fn() }));

vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, put: api.put } };
});
// Edit mode's theme sheet reads the session for its wall presets; signed out, that list is never fetched.
vi.mock('@/providers/AuthProvider', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/providers/AuthProvider')>()),
    useAuth: () => ({ isAuthenticated: false }),
}));
vi.mock('@/providers/EventProvider', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/providers/EventProvider')>()),
    useActiveMember: () => ({ id: 'm-1' }),
    useIsHost: () => true,
}));
// A co-host: only the first one is asked for prices.
vi.mock('@/hooks/useIsPrimaryHost', () => ({ useIsPrimaryHost: () => false }));
// The page's query string; empty unless a test opens the page from a link (followUrl).
const nav = vi.hoisted(() => ({ search: '' }));
vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn() }),
    usePathname: () => '/events/e-1/feed',
    useSearchParams: () => new URLSearchParams(nav.search),
}));

// Opens the page at ?search, and keeps the query string in step with the page's own URL changes.
function followUrl(search: string) {
    nav.search = search;
    // The real address too: an earlier test may have left a ?view= on it, which a sheet's history entry would copy.
    window.history.replaceState(null, '', `/events/e-1/feed${search}`);
    const replaceState = window.history.replaceState.bind(window.history);
    const spy = vi.spyOn(window.history, 'replaceState').mockImplementation((state, unused, url) => {
        nav.search = new URL(String(url), 'http://localhost').search;
        replaceState(state, unused, url);
    });
    onTestFinished(() => {
        spy.mockRestore();
        nav.search = '';
    });
}

// How often an opening is put on the screen: one that is mounted twice starts over.
const overlay = vi.hoisted(() => ({ mounts: vi.fn() }));
vi.mock('@/components/openings/OpeningOverlay', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/components/openings/OpeningOverlay')>();
    const { createElement, useEffect } = await import('react');
    return {
        OpeningOverlay: (props: Parameters<typeof actual.OpeningOverlay>[0]) => {
            useEffect(() => overlay.mounts(), []);
            return createElement(actual.OpeningOverlay, props);
        },
    };
});

// The wizard's theme that couldn't be applied (KAN-345): its notice opens edit mode on the Theme sheet.
const pendingTheme = vi.hoisted(() => ({ showNotice: false }));
vi.mock('@/hooks/usePendingFeedTheme', () => ({
    usePendingFeedTheme: () => ({ showNotice: pendingTheme.showNotice, dismiss: () => (pendingTheme.showNotice = false) }),
}));

// The banner wiring and the layout's frame are under test: every other section is stubbed out.
vi.mock('@/lib/betaFeedback/crashReporter', () => ({ reportCrash: vi.fn() }));
vi.mock('@/hooks/useModuleCopy', () => {
    const copy = (moduleKey: string) => ({ name: moduleKey, description: `${moduleKey} description`, cardLabel: moduleKey, Icon: () => null });
    return {
        useModuleCopy: () => copy,
        useActiveModuleCopy: copy,
        useModuleCopyResolver: () => (_eventType: unknown, moduleKey: string) => copy(moduleKey),
    };
});
vi.mock('@/components/feed/Banner', () => ({
    Banner: ({
        illustrationUrl,
        onIllustrationError,
        actions,
    }: {
        illustrationUrl?: string | null;
        onIllustrationError?: () => void;
        actions?: ReactNode;
    }) => (
        <>
            <button data-testid="banner" data-illustration={illustrationUrl ?? ''} onClick={onIllustrationError} />
            {actions}
        </>
    ),
}));
// next/font only works when Next compiles the file.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
// The translator also answers `has`, which the Settings labels ask before reading a key.
vi.mock('next-intl', () => ({
    useTranslations: () => Object.assign((key: string) => key, { has: () => false, rich: (key: string) => key }),
    useLocale: () => 'en',
}));
// The event's gift account; none unless a test sets it.
const giftAccount = vi.hoisted(() => ({ data: undefined as { iban: string } | undefined }));
vi.mock('@/hooks/useGiftAccount', () => ({ useGiftAccount: () => ({ isLoading: false, data: giftAccount.data }) }));
// Each screen state hides the bottom for its own reason; it is away while any reason holds.
function hiddenFor() {
    const reasons: Record<string, boolean> = {};
    return {
        reasons,
        get away() {
            return Object.values(reasons).some(Boolean);
        },
    };
}
const tabBar = vi.hoisted(() => hiddenFor());
vi.mock('@/hooks/useHideMobileTabBar', () => ({
    useHideMobileTabBar: (active: boolean, reason: string) => {
        tabBar.reasons[reason] = active;
    },
}));
vi.mock('@/hooks/useHideMobileTabBarOnScroll', () => ({ useHideMobileTabBarOnScroll: () => undefined }));
const composerFab = vi.hoisted(() => hiddenFor());
vi.mock('@/hooks/useHideComposerFab', () => ({
    useHideComposerFab: (reason: string, active: boolean) => {
        composerFab.reasons[reason] = active;
    },
}));
vi.mock('@/hooks/useRsvpPromptVisible', () => ({ useRsvpPromptVisible: () => rsvpVisible.value }));
vi.mock('@/components/feed/ComposerCard', () => ({ ComposerCard: () => null }));
vi.mock('@/components/feed/EventSessionActionButtons', () => ({ EventSessionActionButtons: () => <div data-testid="place-buttons" /> }));
vi.mock('@/components/feed/FeedEmptyState', () => ({ FeedEmptyState: () => null }));
vi.mock('@/components/feed/EventInfoSection', () => ({ EventInfoSection: () => <div data-testid="date-row" /> }));
vi.mock('@/components/feed/FeedPageSkeleton', () => ({ FeedPageSkeleton: () => <div data-testid="skeleton" /> }));
vi.mock('@/components/feed/FeedPostRenderer', () => ({ FeedPostRenderer: ({ post }: { post: { id: string } }) => <div data-post={post.id} /> }));
vi.mock('@/components/feed/Header', () => ({
    Header: ({ modeSwitch, countdown }: { modeSwitch?: React.ReactNode; countdown?: React.ReactNode }) => (
        <div data-testid="header">
            {modeSwitch}
            {countdown}
        </div>
    ),
}));
// A part of the page that loads its code only once drawn: it suspends while a test holds it back.
const latePart = vi.hoisted(() => ({ wait: null as Promise<void> | null, asked: vi.fn() }));
vi.mock('@/components/feed/InvitationFooter', () => ({
    InvitationFooter: () => {
        if (latePart.wait) {
            latePart.asked();
            throw latePart.wait;
        }
        return <div data-testid="footer" />;
    },
}));
vi.mock('@/components/feed/PostModal', () => ({ PostModal: () => null }));
vi.mock('@/components/feed/PublishQueueCards', () => ({ PublishQueueCards: () => null }));
vi.mock('@/components/feed/RsvpPrompt', () => ({ RsvpPrompt: () => <div data-testid="rsvp" /> }));
// The invitation's form for a guest, and the same form as a picture for a host. Its code can still be on its way.
const lateForm = vi.hoisted(() => ({ wait: null as Promise<void> | null, asked: vi.fn() }));
vi.mock('@/components/feed/rsvp/LazyInvitationRsvp', () => ({
    LazyMemberInvitationRsvp: () => {
        if (lateForm.wait) {
            lateForm.asked();
            throw lateForm.wait;
        }
        return <div data-testid="rsvp-form" />;
    },
    LazyInvitationRsvpPicture: ({ note }: { note?: boolean }) => <div data-testid={note ? 'rsvp-host' : 'rsvp-picture'} />,
}));
vi.mock('@/hooks/useVendors', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/hooks/useVendors')>()),
    useMyVendorRole: () => ({ data: null, isLoading: false }),
}));
// One list for every render, as a query gives: a new one each time would rebuild the Add section previews forever.
const fonts = vi.hoisted(() => ({ data: [] }));
vi.mock('@/hooks/useAdminInvitationThemes', () => ({ useInvitationFonts: () => fonts }));
vi.mock('@/components/feed/StoriesRow', () => ({ StoriesRow: () => null }));
vi.mock('@/components/pwa/InstallAppBanner', () => ({ InstallAppBanner: () => <div data-testid="install-banner" /> }));
vi.mock('@/components/story/StoryModal', () => ({ StoryModal: () => null }));
vi.mock('@/components/vendors/VendorProfilePrompt', () => ({ VendorProfilePrompt: () => <div data-testid="vendor-prompt" /> }));
vi.mock('@/components/feed/guestOffer/GuestOfferCard', () => ({ GuestOfferCard: () => null }));
// The real viewer needs an IntersectionObserver, which jsdom doesn't have.
vi.mock('@/components/feed/post/MediaViewer', () => ({ MediaViewer: () => <div data-testid="photo-viewer" /> }));
vi.mock('@/components/feed/HeOrShePromptCard', () => ({ HeOrShePromptCard: () => <span>fixed card</span> }));
vi.mock('@/components/feed/sections/FeedHeOrSheSection', () => ({ FeedHeOrSheSection: () => <span>section card</span> }));
vi.mock('@/providers/composer/ComposerContext', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/providers/composer/ComposerContext')>()),
    useComposer: () => ({ openPostComposer: vi.fn(), openPostWithFiles: vi.fn(), canComposePost: true }),
}));
vi.mock('@/components/feed/topBar/FeedTopBar', () => ({
    FeedTopBar: ({ countdown }: { countdown: React.ReactNode }) => <div data-testid="top-bar">{countdown}</div>,
}));
// The host's Share step reads the event's invite links; none here.
vi.mock('@/hooks/useInviteShare', () => ({ useInviteShare: () => ({ available: false, copied: false, share: vi.fn() }) }));

// The setup wizard has its own tests; here it only opens and closes.
vi.mock('@/components/feed/setup/LazyInvitationSetup', () => ({
    LazyInvitationSetup: ({ hasSwitch, onClose }: { hasSwitch: boolean; onClose: () => void }) => (
        <button data-testid="setup" data-switch={hasSwitch} onClick={onClose} />
    ),
}));
vi.mock('@/components/feed/partner/PartnerBrandingPromptModal', () => ({ PartnerBrandingPromptModal: () => <div data-testid="partner-question" /> }));

// jsdom has no matchMedia; the edit sheet asks whether the screen is desktop-wide.
window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia;

// Nor scrolling: the mode switch's one-time tip scrolls to what it points at.
Element.prototype.scrollIntoView = () => undefined;

// jsdom has no layout to watch: the editing bar measures the feed column.
vi.stubGlobal(
    'ResizeObserver',
    class {
        observe() {}
        unobserve() {}
        disconnect() {}
    },
);

afterEach(cleanup);
afterEach(() => {
    rsvpVisible.value = false;
    latePart.wait = null;
    lateForm.wait = null;
    pendingTheme.showNotice = false;
    giftAccount.data = undefined;
    window.localStorage.clear();
});

function savedLayout(...extra: InvitationSection[]): FeedLayoutDto {
    const base = defaultFeedLayout();
    return {
        themeSlug: null,
        revision: 1,
        document: { ...base, sections: [...base.sections, ...extra] },
        design: null,
        imageUrls: {},
        updatedAt: '2026-11-21T10:00:00Z',
    };
}

const dressCode = SAMPLE_SECTIONS.dressCode as InvitationSection;

const dressCodeBlock = () => document.querySelector(`[data-section-id="${dressCode.id}"]`) as HTMLElement | null;

function follows(first: HTMLElement, second: HTMLElement): boolean {
    return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
}
const SMD = [{ moduleKey: 'save_my_date', isAvailable: true, isEnabled: true }];
const SMD_RSVP = [...SMD, { moduleKey: 'rsvp', isAvailable: true, isEnabled: true }];

const toolsOf = (group: HTMLElement) => within(group.querySelector('[data-feed-block-tools]') as HTMLElement);

const somePosts = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `post-${index + 1}`, type: 'TEXT' }));
// The fewest posts that bring the host's photo prompt to guests.
const threePosts = somePosts(3);

// The app shell draws the bar the page publishes; here only its Edit pencil.
function BarPencil() {
    const middle = useFeedBar('e-1')?.middle;
    if (middle?.kind !== 'edit') return null;
    const { run, buttonRef } = middle;
    return <button ref={buttonRef} type="button" aria-label="edit" onClick={run} />;
}

type FeedOptions = {
    description?: string | null;
    endAt?: string | null;
    layout?: FeedLayoutDto | null;
    flag?: boolean;
    isHost?: boolean;
    modules?: { moduleKey: string; isAvailable: boolean; isEnabled: boolean; isAvailableForSetup?: boolean }[];
    status?: 'ACTIVE' | 'DRAFT';
    stories?: boolean;
    startAt?: string | null;
    posts?: boolean;
    feedPosts?: unknown[];
    // How many posts the event has; feedPosts are the ones loaded.
    postCount?: number;
    hasNextPage?: boolean;
    takesGuests?: boolean;
    eventType?: string;
    createdAt?: string;
    wishlist?: boolean;
};

function renderFeed(
    illustrationUrl: string | null,
    {
        description = null,
        endAt = null,
        layout,
        flag = false,
        isHost = false,
        modules = [],
        stories = false,
        startAt = null,
        posts = false,
        feedPosts = [],
        postCount = feedPosts.length,
        hasNextPage = false,
        takesGuests = true,
        eventType = 'WEDDING',
        createdAt = '2020-01-01T10:00:00Z',
        wishlist = false,
        status = 'ACTIVE',
    }: FeedOptions = {},
) {
    // staleTime: the seeded layout counts as fresh, so nothing is fetched for real.
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    if (layout !== undefined) queryClient.setQueryData(feedLayoutKeys.detail('e-1'), layout);
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();
    const event = {
        id: 'e-1',
        title: 'Baptism',
        status,
        eventType,
        createdAt,
        hosts: [],
        partnerBrandingPrompt: null,
        modules,
        capabilities: { takesGuests },
        coverMedia: null,
        description,
        theme: illustrationUrl ? { presetKey: 'dino', backgroundColor: '#aabbcc', illustrationUrl } : null,
        schedule: { startAt, endAt, rsvpDeadline: null, timezone: 'Europe/Athens' },
        sessions: [],
        location: { name: null, address: null },
    } as unknown as EventDetailResponseDto;
    const value = {
        event,
        eventId: 'e-1',
        currentMemberRsvpId: null,
        hasNextPage,
        isFetchingNextPage: false,
        isHost,
        loadMoreRef: { current: null },
        loadingMoreLabel: '',
        moduleFlags: { rsvp: modules.some((module) => module.moduleKey === 'rsvp'), stories, posts, wishlist },
        posts: feedPosts,
        postCount,
    } as unknown as Parameters<typeof FeedPageProvider>[0]['value'];
    const wrap = (children: ReactNode) => (
        <QueryClientProvider client={queryClient}>
            <FeedEditorFlagProvider enabled={flag}>
                <FeedPageProvider value={value}>
                    {/* The route's own boundary (loading.tsx) */}
                    <Suspense fallback={<div data-testid="route-loading" />}>{children}</Suspense>
                </FeedPageProvider>
            </FeedEditorFlagProvider>
        </QueryClientProvider>
    );
    return {
        invalidate,
        ...render(
            wrap(
                <>
                    <FeedPageContent />
                    <BarPencil />
                </>,
            ),
        ),
    };
}

// A block's settings open from the editing bar's ⚙, once the block is selected.
function openSettings(block: HTMLElement) {
    fireEvent.click(block);
    fireEvent.click(screen.getByRole('button', { name: 'sectionSettings.open' }));
}

// Its whole life is under test in useInvitationOpening and OpeningOverlay; here, what the page does around it.
describe('FeedPageContent opening (KAN-349)', { timeout: 15_000 }, () => {
    const withOpening = (opening: string): FeedLayoutDto => {
        const base = defaultFeedLayout();
        return { ...savedLayout(), document: { ...base, overrides: { opening } } };
    };
    const NEW_WEDDING = { flag: true, modules: SMD, layout: withOpening('envelope') };
    const dialog = () => screen.findByRole('dialog', { name: 'Baptism' }, { timeout: 10_000 });

    it('shows a guest the opening over the invitation, and the button at its end', async () => {
        overlay.mounts.mockClear();
        renderFeed(null, NEW_WEDDING);
        await dialog();
        // The page is there under it, its install banner in place, so nothing moves as the opening ends.
        await waitFor(() => expect(screen.getByTestId('footer')).toBeTruthy());
        expect(screen.queryByTestId('skeleton')).toBeNull();
        expect(overlay.mounts).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('install-banner')).toBeTruthy();
        expect(screen.queryByTestId('vendor-prompt')).toBeNull();

        // jsdom has no animations, so Skip ends it at once.
        fireEvent.click(screen.getByRole('button', { name: 'skip' }));
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Baptism' })).toBeNull());
        expect(screen.getByTestId('install-banner')).toBeTruthy();
        expect(screen.getByTestId('vendor-prompt')).toBeTruthy();
        expect(follows(screen.getByRole('button', { name: 'again' }), screen.getByTestId('footer'))).toBe(true);
    });

    // Parts of the page under it load their code only then (the RSVP form, edit mode).
    it('stays on the screen while a part of the page is still loading', async () => {
        overlay.mounts.mockClear();
        latePart.asked.mockClear();
        let arrive = () => {};
        latePart.wait = new Promise<void>((resolve) => (arrive = resolve));
        const { container } = renderFeed(null, NEW_WEDDING);
        await waitFor(() => expect(latePart.asked).toHaveBeenCalled(), { timeout: 10_000 });
        expect(screen.getByRole('dialog', { hidden: true })).toBeVisible();
        expect(screen.queryByTestId('route-loading')).toBeNull();

        latePart.wait = null;
        await act(async () => arrive());
        await waitFor(() => expect(screen.getByTestId('footer')).toBeVisible());
        expect(overlay.mounts).toHaveBeenCalledTimes(1);
        // The focus still ends on the page.
        fireEvent.click(screen.getByRole('button', { name: 'skip' }));
        const page = container.querySelector<HTMLElement>('.outline-none');
        expect(page).toContainElement(screen.getByTestId('footer'));
        await waitFor(() => expect(page).toHaveFocus());
        expect(page).toHaveAttribute('tabindex', '-1');
    });

    // The layout's role question waits for this.
    it('reports itself clear only once the opening has ended', async () => {
        const { unmount } = renderFeed(null, NEW_WEDDING);
        await dialog();
        expect(isFeedClear('e-1')).toBe(false);
        fireEvent.click(screen.getByRole('button', { name: 'skip' }));
        await waitFor(() => expect(isFeedClear('e-1')).toBe(true));
        unmount();
        expect(isFeedClear('e-1')).toBe(false);
    });

    it.each([
        ['a host', { ...NEW_WEDDING, isHost: true }],
        ['an event with no opening', { ...NEW_WEDDING, layout: withOpening('none') }],
    ])('reports itself clear at once for %s', (_who, options) => {
        renderFeed(null, options);
        expect(isFeedClear('e-1')).toBe(true);
    });

    it('leaves a host alone until they ask for it', async () => {
        const { container } = renderFeed(null, { ...NEW_WEDDING, isHost: true });
        // A click on an empty place mustn't focus the page, or the next Tab starts from the top.
        expect((container.firstElementChild as HTMLElement).hasAttribute('tabindex')).toBe(false);
        // Nor does a comment of the code end up on the page.
        expect(container.textContent).not.toContain('//');
        expect(screen.queryByTestId('skeleton')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'again' }));
        await dialog();
    });

    it('has none, and no button, when the host wants none', () => {
        renderFeed(null, { ...NEW_WEDDING, layout: withOpening('none') });
        expect(screen.queryByTestId('skeleton')).toBeNull();
        expect(screen.queryByRole('button', { name: 'again' })).toBeNull();
    });
});

// The host's Preview from the Theme sheet (KAN-351), with the real edit mode and the real overlay.
describe('FeedPageContent opening preview (KAN-351)', { timeout: 15_000 }, () => {
    beforeAll(() => import('@/components/feed/edit/FeedEditTop'), 60_000);

    const card = (name: string) => screen.findByRole('radio', { name }, LAZY_LOOK);
    const opening = () => screen.findByRole('dialog', { name: 'Baptism' }, { timeout: 10_000 });
    const sheet = () => screen.findByRole('dialog', { name: 'theme' }, LAZY_LOOK);
    // The edit row's eye has the same word in this translator.
    const sheetPreview = () => within(screen.getByRole('dialog', { name: 'theme' })).getByRole('button', { name: 'preview' });
    const rsvpBlock = () => screen.getByRole('group', { name: 'sectionNames.feedRsvp', hidden: true });

    // Edit mode with one unsaved change (RSVP hidden), its Theme sheet, and the doors just picked.
    async function pickDoors() {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }, LAZY_LOOK));
        const rsvp = await screen.findByRole('group', { name: 'sectionNames.feedRsvp' }, LAZY_LOOK);
        fireEvent.click(rsvp);
        fireEvent.click(within(rsvp).getByRole('button', { name: 'hide' }));
        screen.getByRole('button', { name: 'themes' }).focus();
        fireEvent.click(screen.getByRole('button', { name: 'themes' }));
        await sheet();
        fireEvent.click(await card('names.doors'));
        return sheetPreview();
    }

    // The sheet again, on its Preview button, with the pick and the other change still held.
    async function expectBack() {
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Baptism' })).toBeNull());
        const theme = await sheet();
        const preview = await within(theme).findByRole('button', { name: 'preview' });
        await waitFor(() => expect(preview).toHaveFocus());
        // The dialog's own first focus comes a frame or so later; the button keeps it.
        await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
        expect(preview).toHaveFocus();
        expect(within(theme).getByRole('radio', { name: 'names.doors' })).toBeChecked();
        expect(within(rsvpBlock()).getByText('hidden')).toBeTruthy();
        expect(screen.queryByText('leaveTitle')).toBeNull();
    }

    it('plays it over the page as guests see it, and Back returns to the sheet', async () => {
        fireEvent.click(await pickDoors());
        await opening();
        expect(document.querySelector('[data-feed-block-tools]')).toBeNull();
        expect(screen.queryByRole('navigation', { name: 'bar', hidden: true })).toBeNull();
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'theme', hidden: true })).toBeNull());

        act(() => window.history.back());
        await expectBack();

        // One more Back is edit mode's own, as before the preview: it asks about the changes.
        act(() => window.history.back());
        expect(await screen.findByText('leaveTitle')).toBeTruthy();
    });

    it.each([
        ['Skip', () => fireEvent.click(screen.getByRole('button', { name: 'skip' }))],
        ['Escape', () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })],
    ])('returns to the sheet by %s, a second time too', async (_name, leave) => {
        const preview = await pickDoors();
        fireEvent.click(preview);
        await opening();
        leave();
        await expectBack();

        fireEvent.click(sheetPreview());
        await opening();
        act(() => window.history.back());
        await expectBack();
        expect(window.localStorage.getItem('storywall.openingSeen.e-1')).toBeNull();
    });

    it('plays once for two quick taps', async () => {
        overlay.mounts.mockClear();
        const preview = await pickDoors();
        fireEvent.click(preview);
        fireEvent.click(preview);
        await opening();
        expect(overlay.mounts).toHaveBeenCalledTimes(1);
    });

    // The doors' code, held until the test lets it arrive or fail. The cards ask for it too, and wait with it.
    function holdDoors() {
        const held = { arrive: async () => {}, fail: async () => {} };
        const load = OPENINGS.doors;
        const wait = new Promise<OpeningComponent>((resolve, reject) => {
            held.arrive = () => act(async () => resolve(await load()));
            held.fail = () => act(async () => reject(new Error('offline')));
        });
        wait.catch(() => undefined);
        const spy = vi.spyOn(OPENINGS, 'doors').mockReturnValue(wait);
        onTestFinished(() => spy.mockRestore());
        return held;
    }
    const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    const tools = () => document.querySelector('[data-feed-block-tools]');
    const done = () => within(screen.getByRole('dialog', { name: 'theme' })).getByRole('button', { name: 'done' });

    it('keeps the sheet and the tools until the opening is ready, and plays it once', async () => {
        overlay.mounts.mockClear();
        const held = holdDoors();
        const preview = await pickDoors();
        fireEvent.click(preview);
        fireEvent.click(preview);
        await settle();
        expect(screen.getByRole('dialog', { name: 'theme' })).toBeTruthy();
        expect(tools()).toBeTruthy();
        expect(screen.queryByRole('dialog', { name: 'Baptism' })).toBeNull();

        await held.arrive();
        await opening();
        expect(tools()).toBeNull();
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'theme', hidden: true })).toBeNull());
        expect(overlay.mounts).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['Done', () => fireEvent.click(done())],
        ['Escape', () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })],
        ['picking none', () => fireEvent.click(within(screen.getByRole('radiogroup', { name: 'heading' })).getByRole('radio', { name: 'none' }))],
        ['Cancel', () => fireEvent.click(screen.getByRole('button', { name: 'cancel' }))],
    ])('calls the preview off by %s while it loads', async (_name, leave) => {
        overlay.mounts.mockClear();
        const held = holdDoors();
        const preview = await pickDoors();
        preview.focus();
        fireEvent.click(preview);
        leave();
        await held.arrive();
        await settle();
        expect(overlay.mounts).not.toHaveBeenCalled();
        expect(screen.queryByRole('dialog', { name: 'Baptism' })).toBeNull();
        expect(tools()).toBeTruthy();
    });

    it('plays the other opening when one is picked while it loads', async () => {
        holdDoors();
        fireEvent.click(await pickDoors());
        fireEvent.click(screen.getByRole('radio', { name: 'names.bow' }));
        expect(within(await opening()).getByRole('img', { name: 'names.bow' })).toBeTruthy();
    });

    it('leaves the focus where it is when a slow load fails', async () => {
        const held = holdDoors();
        const preview = await pickDoors();
        fireEvent.click(preview);
        await settle();
        done().focus();
        await held.fail();
        await settle();
        expect(done()).toHaveFocus();
        expect(tools()).toBeTruthy();
    });

    it.each([
        ['without a preview', false],
        ['after a preview', true],
    ])('puts the focus on Themes when the sheet closes %s', async (_name, previewed) => {
        const preview = await pickDoors();
        if (previewed) {
            fireEvent.click(preview);
            await opening();
            fireEvent.click(screen.getByRole('button', { name: 'skip' }));
            await expectBack();
        }
        fireEvent.click(done());
        await waitFor(() => expect(screen.getByRole('button', { name: 'themes' })).toHaveFocus());
    });

    // A press in a browser leaves the focus on what was pressed.
    const press = (element: HTMLElement) => {
        element.focus();
        fireEvent.click(element);
    };
    const barButton = (tour: 'feedAdd' | 'feedSettings') => document.querySelector(`[data-editor-tour="${tour}"]`) as HTMLElement;
    const themesButton = () => screen.getByRole('button', { name: 'themes', hidden: true });

    it.each(['feedAdd', 'feedSettings'] as const)('leaves the focus with %s when it takes the place of the Theme sheet', async (tour) => {
        await pickDoors();
        fireEvent.click(screen.getByRole('group', { name: 'sectionNames.dressCode' }));
        press(barButton(tour));
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'theme', hidden: true })).toBeNull());
        await settle();
        expect(themesButton()).not.toHaveFocus();
        expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    });

    it('keeps the focus in the opening when edit mode started on the Theme sheet', async () => {
        pendingTheme.showNotice = true;
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        press(await screen.findByRole('button', { name: 'themeNotApplied.pick' }));
        await sheet();
        press(await card('names.doors'));
        press(sheetPreview());
        const playing = await opening();
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'theme', hidden: true })).toBeNull());
        await settle();
        expect(playing).toContainElement(document.activeElement as HTMLElement);
    });

    it.each([
        [
            'the delete dialog is open',
            async () => {
                const block = screen.getByRole('group', { name: 'sectionNames.dressCode' });
                fireEvent.click(block);
                press(within(block).getByRole('button', { name: 'delete' }));
                const dialog = (await screen.findByText('deleteBody')).closest('[role="dialog"]') as HTMLElement;
                await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
            },
        ],
        [
            'the host types on the page',
            async () => {
                press(document.querySelector('[data-smd-text="field:s-dressCode:title"]') as HTMLElement);
                await waitFor(() => expect(document.activeElement?.closest('[data-smd-text]')).not.toBeNull());
            },
        ],
        ['Save runs', async () => press(screen.getByRole('button', { name: 'save' }))],
    ])('calls the preview off when it is ready and %s', async (_name, moveOn) => {
        overlay.mounts.mockClear();
        api.put.mockReturnValue(new Promise(() => undefined));
        const held = holdDoors();
        press(await pickDoors());
        await moveOn();
        await held.arrive();
        await settle();
        expect(overlay.mounts).not.toHaveBeenCalled();
        expect(screen.queryByRole('dialog', { name: 'Baptism' })).toBeNull();
    });

    it.each([
        ["can't load", () => vi.spyOn(OPENINGS, 'doors').mockRejectedValue(new Error('offline'))],
        [
            'throws',
            () =>
                vi.spyOn(OPENINGS, 'doors').mockResolvedValue(() => {
                    throw new Error('broken opening');
                }),
        ],
    ])('leaves the host in the sheet, edits held, when the opening %s', async (_name, breakIt) => {
        const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const broken = breakIt();
        onTestFinished(() => {
            broken.mockRestore();
            errors.mockRestore();
        });
        // Where a press leaves it in a browser.
        const preview = await pickDoors();
        preview.focus();
        fireEvent.click(preview);
        await waitFor(() => expect(broken.mock.calls.length).toBeGreaterThan(1));
        await settle();
        await expectBack();
    });
});

describe('FeedPageContent theme illustration', () => {
    it('passes the theme illustration to the banner', () => {
        renderFeed('https://media.example/dino.webp');
        expect(screen.getByTestId('banner').dataset.illustration).toBe('https://media.example/dino.webp');
    });

    it('refetches the event detail once when the illustration fails to load', () => {
        const { invalidate } = renderFeed('https://media.example/dino.webp');
        fireEvent.click(screen.getByTestId('banner'));
        fireEvent.click(screen.getByTestId('banner'));
        expect(invalidate).toHaveBeenCalledTimes(1);
        expect(invalidate).toHaveBeenCalledWith({ queryKey: eventKeys.detail('e-1') });
    });

    it('does nothing for an error without an illustration', () => {
        const { invalidate } = renderFeed(null);
        fireEvent.click(screen.getByTestId('banner'));
        expect(invalidate).not.toHaveBeenCalled();
    });
});

describe("FeedPageContent's own questions around the setup wizard", { timeout: 15_000 }, () => {
    const host = { flag: true, isHost: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' };
    const TIP = 'modeSwitchTip.title';

    it("asks nothing when the wizard closes: the switch's tip and the partner's question wait for the next visit", async () => {
        renderFeed(null, { ...host, createdAt: EVERY_SECTION_SINCE });
        const wizard = await screen.findByTestId('setup', {}, { timeout: 10_000 });
        expect(wizard.dataset.switch).toBe('true');
        fireEvent.click(wizard);
        await waitFor(() => expect(screen.queryByTestId('setup')).toBeNull());
        await act(() => new Promise((resolve) => setTimeout(resolve, EDITOR_TOUR_DELAY_MS + 100)));
        expect(screen.queryByText(TIP)).toBeNull();
        expect(screen.queryByTestId('partner-question')).toBeNull();
    });

    it('asks both as before on an event without the wizard', async () => {
        renderFeed(null, host);
        expect(await screen.findByText(TIP, {}, { timeout: 10_000 })).toBeTruthy();
        expect(screen.getByTestId('partner-question')).toBeTruthy();
    });
});

// The look loads lazily; with the whole suite running at once it can take more than a second.
const LAZY_LOOK = { timeout: 10_000 };

describe('FeedPageContent layout', { timeout: 15_000 }, () => {
    // Edit mode's code is the largest part here. Loaded once first, so the first test to open it doesn't wait for it.
    beforeAll(() => import('@/components/feed/edit/FeedEditTop'), 60_000);

    it("never draws the event's description, on the default layout either (KAN-324)", () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: null });
        expect(screen.getByTestId('banner')).toBeTruthy();
        expect(screen.queryByText('Hello')).toBeNull();
        expect(screen.queryByRole('button', { name: 'invitation' })).toBeNull();
    });

    it('opens a Save my date event on Invitation before its day: every block', async () => {
        renderFeed(null, {
            description: 'Hello',
            flag: true,
            layout: savedLayout(dressCode),
            modules: SMD_RSVP,
            startAt: '2099-06-01T15:00:00Z',
            stories: true,
        });
        expect(await screen.findByTestId('rsvp-form', {}, LAZY_LOOK)).toBeTruthy();
        expect(screen.queryByText('Hello')).toBeNull();
        expect(screen.getByRole('button', { name: 'invitation' }).getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('#stories')).toBeNull();
        expect(document.querySelector('#posts')).toBeNull();
    });

    it.each([
        ['with a Places section', [createSection('locations', 'WEDDING')]],
        ['without one', []],
    ])("leaves the cover's place buttons out of the invitation, %s", async (_name, sections) => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode, ...sections), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        await waitFor(() => expect(dressCodeBlock()).toBeTruthy(), LAZY_LOOK);
        expect(screen.getByTestId('banner')).toBeTruthy();
        expect(screen.queryByTestId('place-buttons')).toBeNull();
    });

    it("leaves the cover's gift button out of the invitation, and out of the host's preview of it", async () => {
        giftAccount.data = { iban: 'GR16' };
        renderFeed(null, {
            flag: true,
            layout: savedLayout(dressCode),
            isHost: true,
            modules: SMD_RSVP,
            startAt: '2099-06-01T15:00:00Z',
            wishlist: true,
        });
        await waitFor(() => expect(dressCodeBlock()).toBeTruthy(), LAZY_LOOK);
        expect(screen.getByTestId('banner')).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'wishlist' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'edit' }));
        fireEvent.click(await screen.findByRole('button', { name: 'preview' }, LAZY_LOOK));
        expect(screen.getByTestId('banner')).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'wishlist' })).toBeNull();
    });

    it("keeps the cover's place and gift buttons on Social Feed", () => {
        giftAccount.data = { iban: 'GR16' };
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2020-06-01T15:00:00Z', wishlist: true });
        expect(screen.getByTestId('place-buttons')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'wishlist' })).toBeTruthy();
    });

    it("keeps the cover's gift button on the one page of an event without an invitation", () => {
        giftAccount.data = { iban: 'GR16' };
        renderFeed(null, { layout: savedLayout(), modules: [], wishlist: true });
        expect(screen.getByRole('link', { name: 'wishlist' })).toBeTruthy();
    });

    it('opens on Feed from the event day: stories and posts, no details or RSVP', async () => {
        rsvpVisible.value = true;
        renderFeed(null, {
            description: 'Hello',
            flag: true,
            layout: savedLayout(dressCode),
            modules: SMD,
            startAt: '2020-06-01T15:00:00Z',
            stories: true,
        });
        expect(await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK)).toBeTruthy();
        expect(screen.getByRole('button', { name: 'socialFeed' }).getAttribute('aria-pressed')).toBe('true');
        expect(document.querySelector('#stories')).toBeTruthy();
        expect(document.querySelector('#posts')).toBeTruthy();
        expect(screen.queryByTestId('rsvp')).toBeNull();
    });

    it('switches modes from the pill and remembers the pick', async () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        fireEvent.click(await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK));
        expect(screen.getByRole('button', { name: 'socialFeed' }).getAttribute('aria-pressed')).toBe('true');
        expect(window.localStorage.getItem('storywall.feedMode.e-1')).toContain('"mode":"feed"');
    });

    it('draws the switch once, under the cover, also after a scroll', async () => {
        const frames = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => {
            run(0);
            return 0;
        });
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        const half = await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK);
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, -400, 100, 40));
        fireEvent.scroll(document);
        expect(screen.getAllByRole('button', { name: 'socialFeed' })).toEqual([half]);
        expect(half.closest('.invisible')).toBeNull();
        vi.mocked(Element.prototype.getBoundingClientRect).mockRestore();
        frames.mockRestore();
    });

    it('keeps the phone bar on Invitation (KAN-344), and keeps it away only while the host edits', async () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK);
        expect(tabBar.away).toBe(false);
    });

    it('publishes the Social Feed button as the Invitation bar middle for a guest', async () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK);
        await waitFor(() => expect(feedBarSnapshot()?.middle?.kind).toBe('socialFeed'));
    });

    it('has no header on Invitation, which ends with the footer, and the header alone on Social Feed', async () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        const socialFeed = await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK);
        expect(screen.queryByTestId('header')).toBeNull();
        expect(dressCodeBlock()).toContainElement(screen.getByTestId('footer'));
        fireEvent.click(socialFeed);
        expect(screen.getByTestId('header')).toBeTruthy();
        expect(screen.queryByTestId('footer')).toBeNull();
    });

    // Its code is asked for only once the guest's role is known, after the page.
    it('leaves the invitation on the screen while the RSVP form loads', async () => {
        lateForm.asked.mockClear();
        let arrive = () => {};
        lateForm.wait = new Promise<void>((resolve) => (arrive = resolve));
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        await waitFor(() => expect(lateForm.asked).toHaveBeenCalled(), LAZY_LOOK);
        await waitFor(() => expect(screen.getByTestId('footer')).toBeVisible());
        expect(screen.queryByTestId('skeleton')).toBeNull();

        lateForm.wait = null;
        await act(async () => arrive());
        await waitFor(() => expect(screen.getByTestId('rsvp-form')).toBeVisible());
    });

    it('moves the footer to the last section guests get when the host hides one while editing, with nothing in it to press', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }, LAZY_LOOK));
        const last = await screen.findByRole('group', { name: `sectionNames.${dressCode.type}` }, LAZY_LOOK);
        expect(last).toContainElement(screen.getByTestId('footer'));
        expect(screen.getByTestId('footer').closest('[inert]')).toBeTruthy();
        fireEvent.click(last);
        fireEvent.click(within(last).getByRole('button', { name: 'hide' }));
        expect(screen.getByRole('group', { name: 'sectionNames.feedRsvp' })).toContainElement(screen.getByTestId('footer'));
    });

    it('has the header and no footer on the one page', () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode) });
        expect(screen.getByTestId('header')).toBeTruthy();
        expect(screen.queryByTestId('footer')).toBeNull();
    });

    it('draws an event sold as an invitation alone as the invitation, with no switch', async () => {
        renderFeed(null, {
            description: 'Hello',
            flag: true,
            layout: savedLayout(dressCode),
            modules: SMD,
            startAt: '2020-06-01T15:00:00Z',
            takesGuests: false,
        });
        expect(await screen.findByTestId('footer', {}, LAZY_LOOK)).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'socialFeed' })).toBeNull();
        expect(screen.queryByTestId('header')).toBeNull();
        expect(screen.getByTestId('footer')).toBeTruthy();
        expect(document.querySelector('#posts')).toBeNull();
    });

    it('keeps the tab bar on the one page', () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode) });
        expect(tabBar.away).toBe(false);
    });

    it('shows the date row in Social Feed mode only', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2020-06-01T15:00:00Z' });
        expect(await screen.findByTestId('date-row', {}, LAZY_LOOK)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'invitation' }));
        expect(screen.queryByTestId('date-row')).toBeNull();
    });

    it('draws the date row on the one page (KAN-344)', () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode), stories: true });
        expect(document.querySelector('#stories')).toBeTruthy();
        expect(screen.queryByTestId('date-row')).toBeTruthy();
    });

    // Countdown.started: what a finished countdown says. Without a date it counted to 1970.
    it('counts down to the date, and has no countdown without one', () => {
        const dated = renderFeed(null, { stories: true, startAt: '2020-06-01T15:00:00Z' });
        expect(screen.getByText('started')).toBeTruthy();
        dated.unmount();
        renderFeed(null, { stories: true });
        expect(screen.queryByText('started')).toBeNull();
    });

    it('keeps the countdown in the header without an invitation, and the bar above the stories', () => {
        renderFeed(null, { stories: true, startAt: '2020-06-01T15:00:00Z' });
        expect(within(screen.getByTestId('header')).getByText('started')).toBeTruthy();
        const bar = screen.getByTestId('top-bar');
        expect(within(bar).queryByText('started')).toBeNull();
        expect(follows(bar, document.querySelector('#stories') as HTMLElement)).toBe(true);
    });

    it('puts the countdown in the bar when the header has the switch', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), modules: SMD_RSVP, startAt: '2020-06-01T15:00:00Z', stories: true });
        expect(within(await screen.findByTestId('top-bar')).getByText('started')).toBeTruthy();
        expect(within(screen.getByTestId('header')).queryByText('started')).toBeNull();
        expect(screen.getAllByTestId('top-bar')).toHaveLength(1);
    });

    it('keeps the bar when the plan has no posts', () => {
        renderFeed(null, { stories: true, posts: false, startAt: '2020-06-01T15:00:00Z' });
        expect(screen.getAllByTestId('top-bar')).toHaveLength(1);
    });

    it('draws one page without Save my date: no switch, nothing folded', () => {
        renderFeed(null, { description: 'Hello', flag: true, layout: savedLayout(dressCode), stories: true });
        expect(screen.queryByRole('button', { name: 'invitation' })).toBeNull();
        expect(document.querySelector('#stories')).toBeTruthy();
    });

    it('keeps the sections after the event, but not RSVP (KAN-323)', async () => {
        rsvpVisible.value = true;
        renderFeed(null, { description: 'Hello', endAt: '2020-01-01T00:00:00Z', flag: true, layout: savedLayout(dressCode) });
        // The look loads lazily; the cover shows once it has.
        expect(await screen.findByTestId('banner', {}, LAZY_LOOK)).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'invitation' })).toBeNull();
        expect(screen.queryByTestId('rsvp')).toBeNull();
    });

    it('ignores a saved layout while the flag is off', () => {
        renderFeed(null, { description: 'Hello', flag: false, layout: savedLayout(dressCode) });
        expect(screen.getByTestId('banner')).toBeTruthy();
        expect(dressCodeBlock()).toBeNull();
        expect(screen.queryByRole('button', { name: 'invitation' })).toBeNull();
    });
});

// The edit code loads lazily, so the first lookup after tapping Edit waits for it.
describe('FeedPageContent RSVP place', { timeout: 15_000 }, () => {
    it('draws RSVP where the host put it on a Save my date event', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        const rsvp = await screen.findByTestId('rsvp-form', {}, LAZY_LOOK);
        await waitFor(() => expect(dressCodeBlock()).toBeTruthy(), LAZY_LOOK);
        expect(follows(rsvp, dressCodeBlock()!)).toBe(true);
    });

    it('keeps RSVP last without Save my date', async () => {
        rsvpVisible.value = true;
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), stories: true });
        const rsvp = await screen.findByTestId('rsvp', {}, LAZY_LOOK);
        expect(follows(document.querySelector('#stories') as HTMLElement, rsvp)).toBe(true);
    });
});

// KAN-320: the phase card above the first post and the bar the page hands the phone tab bar.
describe('FeedPageContent on an unpaid event', { timeout: 15_000 }, () => {
    beforeAll(() => import('@/components/feed/edit/FeedEditTop'), 60_000);

    // As FeedPageBoundary hands it over: what the invitation is made of counts as available.
    const draft = {
        flag: true,
        isHost: true,
        status: 'DRAFT' as const,
        layout: savedLayout(dressCode),
        modules: SMD_RSVP.map((module) => ({ ...module, isAvailableForSetup: true })),
        startAt: '2099-06-01T15:00:00Z',
        feedPosts: threePosts,
        eventType: 'OTHER',
    };
    const notPublished = () => screen.queryByRole('region', { name: 'title' });

    it('is the invitation with its own bar: no switch, no posts, no composer and no phone bar', async () => {
        renderFeed(null, draft);
        expect(await screen.findByTestId('rsvp-host', {}, LAZY_LOOK)).toBeTruthy();
        expect(notPublished()).toBeTruthy();
        expect(screen.getByRole('link', { name: 'payAndPublish' }).getAttribute('href')).toBe('/events/e-1/manage');
        expect(screen.queryByRole('button', { name: 'invitation' })).toBeNull();
        expect(document.querySelector('#posts')).toBeNull();
        expect(document.querySelector('#stories')).toBeNull();
        expect(feedBarSnapshot()).toBeNull();
        expect(screen.queryByTestId('partner-question')).toBeNull();
    });

    it('gives its place to the editing bar, and is back when editing ends', async () => {
        renderFeed(null, draft);
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        expect(await screen.findByRole('button', { name: 'cancel' }, LAZY_LOOK)).toBeTruthy();
        expect(notPublished()).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        await waitFor(() => expect(notPublished()).toBeTruthy());
    });

    it('is gone once the event is paid', async () => {
        renderFeed(null, { ...draft, status: 'ACTIVE' });
        await screen.findByTestId('rsvp-host', {}, LAZY_LOOK);
        expect(notPublished()).toBeNull();
    });

    it('waits while the setup guide is open', async () => {
        renderFeed(null, { ...draft, eventType: 'WEDDING', createdAt: EVERY_SECTION_SINCE });
        fireEvent.click(await screen.findByTestId('setup', {}, LAZY_LOOK));
        await waitFor(() => expect(notPublished()).toBeTruthy());
    });
});

describe('FeedPageContent phase card and bar', { timeout: 15_000 }, () => {
    const prompt = { ...createFeedModeSection('feedPrompt', () => 'p'), data: { text: 'Show us' } } as InvitationSection;

    it("shows the host's photo prompt once with the posts on the day, with no phase card for now", async () => {
        renderFeed(null, { flag: true, layout: savedLayout(prompt), posts: true, feedPosts: threePosts, startAt: new Date().toISOString() });
        const posts = document.querySelector('#posts') as HTMLElement;
        await waitFor(() => expect(posts.textContent).toContain('Show us'));
        expect(screen.getAllByText('Show us')).toHaveLength(1);
    });

    it('hands the bar the next step, and takes it away on leaving', async () => {
        rsvpVisible.value = true;
        const { unmount } = renderFeed(null, { flag: true, layout: savedLayout(), posts: true, startAt: '2099-06-01T15:00:00Z' });
        await waitFor(() => expect(feedBarSnapshot()?.main?.step).toBe('rsvp'));
        expect(feedBarSnapshot()?.eventId).toBe('e-1');
        unmount();
        expect(feedBarSnapshot()).toBeNull();
    });

    it('hands the bar to the Invitation (KAN-344), with the tab bar and the + left to it', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        expect(await screen.findByTestId('banner', {}, LAZY_LOOK)).toBeTruthy();
        await waitFor(() => expect(feedBarSnapshot()).not.toBeNull());
        expect(tabBar.away).toBe(false);
        expect(composerFab.away).toBe(false);
    });

    it('keeps the + where the feed has it', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), posts: true, startAt: '2099-06-01T15:00:00Z' });
        await waitFor(() => expect(feedBarSnapshot()).not.toBeNull());
        expect(composerFab.away).toBe(false);
    });
});

describe('FeedPageContent feed sections', { timeout: 15_000 }, () => {
    const prompt = { ...createFeedModeSection('feedPrompt', () => 'p'), data: { text: 'Show us' } } as InvitationSection;
    const heOrShe = createFeedModeSection('feedHeOrShe', () => 'h');
    const pinned = {
        ...createFeedModeSection('feedPinned', () => 'pin'),
        data: { photos: [{ id: 'one', image: { source: 'media', mediaId: 'm-1' } }] },
    } as InvitationSection;
    const withPhoto = { ...savedLayout(pinned), imageUrls: { 'm-1': 'https://media.test/one.jpg' } };

    it('draws the photo prompt with the posts, as a post from the event, and RSVP above the posts on the one page', async () => {
        rsvpVisible.value = true;
        renderFeed(null, { flag: true, layout: savedLayout(prompt), posts: true, feedPosts: threePosts });
        const posts = document.querySelector('#posts') as HTMLElement;
        const card = screen.getByTestId('feed-prompt-post');
        expect(posts.contains(card)).toBe(true);
        expect(within(card).getByText('Show us')).toBeTruthy();
        expect(within(card).getByRole('img', { name: 'Baptism' })).toBeTruthy();
        expect(screen.getAllByText('Show us')).toHaveLength(1);
        // No phase card for now: RSVP is back in its own place, above the posts.
        expect(follows(await screen.findByTestId('rsvp'), posts)).toBe(true);
    });

    it('draws the photo prompt in Social Feed mode only, with Save my date', async () => {
        renderFeed(null, {
            flag: true,
            layout: savedLayout(prompt),
            modules: SMD,
            startAt: '2020-06-01T15:00:00Z',
            stories: true,
            posts: true,
            feedPosts: threePosts,
        });
        const line = await screen.findByText('Show us', {}, LAZY_LOOK);
        expect((document.querySelector('#posts') as HTMLElement).contains(line)).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: 'invitation' }));
        expect(screen.queryByText('Show us')).toBeNull();
    });

    it('gives a host the photo prompt with its pencil on any plan, and the question without a prompt (KAN-344)', () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, posts: true });
        const card = screen.getByTestId('feed-prompt-post');
        expect(within(card).getByText('question')).toBeTruthy();
        fireEvent.click(within(card).getByRole('button', { name: 'edit' }));
        expect(within(card).getByRole('textbox', { name: 'question' })).toBeTruthy();
        expect(within(card).getByRole('button', { name: 'save' })).toBeTruthy();
    });

    it("starts a host's edit of a hidden prompt from an empty box, while the post shows the question (KAN-344)", () => {
        renderFeed(null, { flag: true, layout: savedLayout({ ...prompt, visible: false }), isHost: true, posts: true });
        const card = screen.getByTestId('feed-prompt-post');
        expect(within(card).queryByText('Show us')).toBeNull();
        expect(within(card).getByText('question')).toBeTruthy();
        fireEvent.click(within(card).getByRole('button', { name: 'edit' }));
        expect((within(card).getByRole('textbox', { name: 'question' }) as HTMLTextAreaElement).value).toBe('');
    });

    it('shows a guest no photo prompt without one, and no pencil with one (KAN-344)', () => {
        const { unmount } = renderFeed(null, { flag: true, layout: savedLayout(), posts: true, feedPosts: threePosts });
        expect(screen.queryByTestId('feed-prompt-post')).toBeNull();
        unmount();
        renderFeed(null, { flag: true, layout: savedLayout(prompt), posts: true, feedPosts: threePosts });
        const card = screen.getByTestId('feed-prompt-post');
        expect(within(card).queryByRole('button', { name: 'edit' })).toBeNull();
    });

    it('draws one photo prompt in a long feed, in the place all its posts give it and not only the loaded ones', () => {
        renderFeed(null, { flag: true, layout: savedLayout(prompt), posts: true, feedPosts: somePosts(20), postCount: 34, hasNextPage: true });
        const card = screen.getByTestId('feed-prompt-post');
        // 34 posts: after post 2 (20 would put it after post 3).
        expect((card.previousElementSibling as HTMLElement).dataset.post).toBe('post-2');
    });

    it.each([0, 1, 2])('asks guests for no photos while the feed has %i posts, and still gives the host the prompt to change', (count) => {
        const feed = { flag: true, layout: savedLayout(prompt), posts: true, feedPosts: somePosts(count) };
        const { unmount } = renderFeed(null, feed);
        expect(screen.queryByTestId('feed-prompt-post')).toBeNull();
        unmount();
        renderFeed(null, { ...feed, isHost: true });
        expect(within(screen.getByTestId('feed-prompt-post')).getByRole('button', { name: 'edit' })).toBeTruthy();
    });

    it("leaves Save my date's sections out of the one page", () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode, prompt), posts: true, feedPosts: threePosts });
        expect(screen.getByText('Show us')).toBeTruthy();
        // Without them the layout needs no invitation look, so the feed draws plainly.
        expect(document.querySelector('.smd-invitation')).toBeNull();
    });

    it('draws no saved pinned photos while they are off, on the page or in edit mode', async () => {
        renderFeed(null, { flag: true, layout: withPhoto });
        expect(screen.queryByAltText('photoAlt')).toBeNull();
        cleanup();

        renderFeed(null, { flag: true, layout: withPhoto, isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }, LAZY_LOOK));
        await screen.findByRole('button', { name: 'cancel' }, LAZY_LOOK);
        expect(screen.queryByRole('group', { name: 'sectionNames.feedPinned' })).toBeNull();
        expect(screen.queryByAltText('photoAlt')).toBeNull();
    });

    it('always draws the fixed Boy or Girl card, never a saved Boy or Girl section (KAN-344)', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), posts: true });
        expect(screen.getByText('fixed card')).toBeTruthy();
        cleanup();

        renderFeed(null, { flag: true, layout: savedLayout({ ...heOrShe, visible: false }), posts: true });
        expect(screen.getByText('fixed card')).toBeTruthy();
        expect(screen.queryByText('section card')).toBeNull();
        cleanup();

        renderFeed(null, { flag: true, layout: savedLayout(heOrShe), posts: true });
        expect(screen.getByText('fixed card')).toBeTruthy();
        expect(screen.queryByText('section card')).toBeNull();
        cleanup();

        renderFeed(null, { flag: true, layout: savedLayout(heOrShe), modules: SMD_RSVP, startAt: '2020-06-01T15:00:00Z', posts: true });
        expect(await screen.findByText('fixed card', {}, LAZY_LOOK)).toBeTruthy();
        expect(screen.queryByText('section card')).toBeNull();
    });
});

describe('FeedPageContent edit mode', { timeout: 15_000 }, () => {
    it('lets the host drag and delete RSVP on a Save my date event', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const rsvp = await screen.findByRole('group', { name: 'sectionNames.feedRsvp' }, LAZY_LOOK);
        expect(toolsOf(rsvp).queryAllByRole('button')).toHaveLength(0);
        fireEvent.click(rsvp);
        expect(toolsOf(rsvp).getByRole('button', { name: 'drag' })).toBeTruthy();
        expect(toolsOf(rsvp).getByRole('button', { name: 'delete' })).toBeTruthy();
    });

    it("asks before RSVP's delete, then adds RSVP back from its tile", async () => {
        const modules = SMD_RSVP;
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules, startAt: '2099-06-01T15:00:00Z' });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const rsvp = await screen.findByRole('group', { name: 'sectionNames.feedRsvp' }, LAZY_LOOK);
        fireEvent.click(rsvp);
        fireEvent.click(toolsOf(rsvp).getByRole('button', { name: 'delete' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText('deleteBody')).toBeTruthy();
        expect(screen.getByRole('group', { name: 'sectionNames.feedRsvp', hidden: true })).toBeTruthy();
        fireEvent.click(within(dialog).getByRole('button', { name: 'deleteConfirm' }));
        await waitFor(() => expect(screen.queryByRole('group', { name: 'sectionNames.feedRsvp' })).toBeNull());

        fireEvent.click(screen.getByRole('button', { name: 'sections.add' }));
        fireEvent.click(await screen.findByRole('button', { name: 'rsvp' }));
        expect(await screen.findByRole('group', { name: 'sectionNames.feedRsvp' })).toBeTruthy();
    });

    it('shows a host the form too, and it as guests see it in the preview', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        expect(await screen.findByTestId('rsvp-host', {}, LAZY_LOOK)).toBeTruthy();
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const block = await screen.findByRole('group', { name: 'sectionNames.feedRsvp' }, LAZY_LOOK);
        expect(within(block).getByTestId('rsvp-host')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'preview' }));
        expect(await screen.findByTestId('rsvp-picture')).toBeTruthy();
    });

    it('swaps the phone bar for the editing bar, with Save and Cancel above the cover', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }, LAZY_LOOK));
        const cancel = await screen.findByRole('button', { name: 'cancel' }, LAZY_LOOK);
        expect(screen.queryByTestId('header')).toBeNull();
        const cover = screen.getByRole('group', { name: 'sectionNames.feedCover' });
        expect(cover.contains(cancel)).toBe(false);
        expect(follows(cancel, cover)).toBe(true);
        expect(follows(screen.getByRole('button', { name: 'invitation' }), cover)).toBe(true);
        // The editing bar in place of the phone bar and its +.
        expect(screen.getByRole('navigation', { name: 'bar' })).toBeTruthy();
        expect(tabBar.away).toBe(true);
        expect(composerFab.away).toBe(true);
    });

    afterEach(() => api.put.mockReset());

    // First in this block: once the edit code is in, later taps never wait for it.
    it('keeps the feed top on screen while the edit code loads', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        expect(screen.getByTestId('banner')).toBeTruthy();
        expect(await screen.findByRole('group', { name: 'sectionNames.feedCover' }, LAZY_LOOK)).toBeTruthy();
    });

    it('moves focus to Cancel in edit mode, and back to Edit after', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const cancel = await screen.findByRole('button', { name: 'cancel' }, LAZY_LOOK);
        expect(document.activeElement).toBe(cancel);
        fireEvent.click(cancel);
        const edit = await screen.findByRole('button', { name: 'edit' });
        expect(document.activeElement).toBe(edit);
    });

    it('shows Edit to a host only', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD });
        expect(await screen.findByRole('button', { name: 'edit' })).toBeTruthy();
        cleanup();
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: false });
        expect(screen.queryByRole('button', { name: 'edit' })).toBeNull();
    });

    it('draws the switch over the top of the cover on phones, with the pencil in the bar', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        const edit = await screen.findByRole('button', { name: 'edit' }, LAZY_LOOK);
        // Over the cover, inside its box, so the row takes no room of its own.
        const row = screen.getByRole('button', { name: 'invitation' }).closest('.absolute')!;
        expect(row.parentElement).toHaveClass('relative');
        expect(row.parentElement).toContainElement(screen.getByTestId('banner'));
        expect(row).not.toContainElement(edit);
    });

    // Owner, 2026-12-29: a computer has the switch at the top of the right sidebar, which draws the one the page publishes.
    it.each([
        ['the Invitation', '2099-06-01T15:00:00Z'],
        ['Social Feed', '2020-06-01T15:00:00Z'],
    ])('leaves the switch to the sidebar on a computer, on %s', async (_, startAt) => {
        const matchMedia = vi
            .spyOn(window, 'matchMedia')
            .mockImplementation(
                (query) => ({ matches: query === MD_MEDIA_QUERY, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
            );
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD_RSVP, startAt });
        await waitFor(() => expect(feedBarSnapshot()?.modeSwitch).toBeTruthy(), LAZY_LOOK);
        expect(screen.queryByRole('button', { name: 'socialFeed' })).toBeNull();
        matchMedia.mockRestore();
    });

    it('gives the focus back to the pencil in the bar when editing ends', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }, LAZY_LOOK));
        fireEvent.click(await screen.findByRole('button', { name: 'cancel' }, LAZY_LOOK));
        await waitFor(() => expect(screen.getByRole('button', { name: 'edit' })).toHaveFocus());
    });

    it("draws a guest's switch over the cover too", async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        const half = await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK);
        expect(half.closest('.absolute')!.parentElement).toContainElement(screen.getByTestId('banner'));
    });

    it('puts the switch in the header on Social Feed, with no pencil and none under the cover', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD_RSVP, startAt: '2020-06-01T15:00:00Z', stories: true });
        const half = await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK);
        expect(screen.getByTestId('header')).toContainElement(half);
        expect(screen.queryByRole('button', { name: 'edit' })).toBeNull();
    });

    it('draws no switch and no pencil on the one page, whose header is the logo alone', () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: [], startAt: null, stories: true });
        expect(screen.getByTestId('header')).toBeEmptyDOMElement();
        expect(screen.queryByRole('button', { name: 'edit' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'invitation' })).toBeNull();
    });

    it('asks a host to press Edit on an invitation with no blocks, and starts edit mode (KAN-326)', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        const start = await screen.findByRole('button', { name: 'emptyInvitationAction' }, LAZY_LOOK);
        expect(screen.getByRole('img', { name: 'emptyInvitationAlt' })).toBeTruthy();
        expect(follows(start, screen.getByTestId('footer'))).toBe(true);
        fireEvent.click(start);
        expect(await screen.findByRole('button', { name: 'cancel' }, LAZY_LOOK)).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'emptyInvitationAction' })).toBeNull();
    });

    it.each([
        ['a guest', { isHost: false, layout: savedLayout(), startAt: '2099-06-01T15:00:00Z' }],
        ['an invitation with a block', { isHost: true, layout: savedLayout(dressCode), startAt: '2099-06-01T15:00:00Z' }],
        ['Social Feed mode', { isHost: true, layout: savedLayout(), startAt: '2020-06-01T15:00:00Z' }],
    ])('shows no empty invitation card to %s', async (_, options) => {
        renderFeed(null, { flag: true, modules: SMD, ...options });
        expect(await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK)).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'emptyInvitationAction' })).toBeNull();
    });

    it('leaves for Social Feed from the switch while editing, asking first with changes', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD_RSVP, startAt: '2099-06-01T15:00:00Z' });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }, LAZY_LOOK));
        const rsvp = await screen.findByRole('group', { name: 'sectionNames.feedRsvp' }, LAZY_LOOK);
        expect(screen.queryByRole('button', { name: 'edit' })).toBeNull();
        fireEvent.click(rsvp);
        fireEvent.click(within(rsvp).getByRole('button', { name: 'hide' }));
        fireEvent.click(screen.getByRole('button', { name: 'socialFeed' }));
        const ask = await screen.findByRole('dialog');
        expect(within(ask).getByText('leaveTitle')).toBeTruthy();
        expect(screen.queryByTestId('header')).toBeNull();
        fireEvent.click(within(ask).getByRole('button', { name: 'leave' }));
        expect(await screen.findByTestId('header')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'cancel' })).toBeNull();
    });

    it('keeps the Invitation editor when a Social Feed pick lands while editing, and switches once done (KAN-344)', async () => {
        followUrl('');
        renderFeed(null, {
            flag: true,
            layout: savedLayout(dressCode),
            isHost: true,
            modules: SMD_RSVP,
            startAt: '2099-06-01T15:00:00Z',
            stories: true,
        });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }, LAZY_LOOK));
        await screen.findByRole('button', { name: 'cancel' }, LAZY_LOOK);
        // A link's ?view=feed and the stored pick both say Social Feed.
        act(() => {
            window.history.replaceState(null, '', '/events/e-1/feed?view=feed');
            saveFeedModePick('e-1', { mode: 'feed', savedDay: '2026-12-18' });
        });
        expect(screen.getByRole('button', { name: 'cancel' })).toBeTruthy();
        expect(screen.getByRole('group', { name: `sectionNames.${dressCode.type}` })).toBeTruthy();
        expect(screen.queryByTestId('header')).toBeNull();
        expect(dressCodeBlock()).toContainElement(screen.getByTestId('footer'));
        expect(document.querySelector('#posts')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        expect(await screen.findByTestId('header')).toBeTruthy();
        expect(screen.queryByTestId('footer')).toBeNull();
    });

    it('gives a host without Save my date no edit mode, from a Start editing link either (KAN-344)', async () => {
        followUrl('?edit=blocks');
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: [], posts: true });
        await waitFor(() => expect(nav.search).toBe(''));
        // The photo prompt's own pencil stays: it edits the prompt in place, not the feed.
        const pencils = screen.queryAllByRole('button', { name: 'edit' }).filter((button) => !button.closest('[data-testid="feed-prompt-post"]'));
        expect(pencils).toHaveLength(0);
        expect(screen.queryByRole('button', { name: 'cancel' })).toBeNull();
        expect(screen.getByTestId('header')).toBeTruthy();
    });

    it('opens edit mode on the Invitation from a Start editing link that lands on Social Feed (KAN-344)', async () => {
        followUrl('?edit=blocks');
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD_RSVP, startAt: '2020-06-01T15:00:00Z', stories: true });
        expect(await screen.findByRole('button', { name: 'cancel' }, LAZY_LOOK)).toBeTruthy();
        expect(nav.search).toBe('?view=invitation');
        expect(screen.queryByTestId('header')).toBeNull();
        expect(screen.getByTestId('footer')).toBeTruthy();
    });

    it('lists every block while editing, and Cancel leaves at once with no changes', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules: SMD_RSVP });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        expect(await screen.findByRole('group', { name: 'sectionNames.feedCover' }, LAZY_LOOK)).toBeTruthy();
        expect(screen.getByRole('group', { name: 'sectionNames.feedRsvp' })).toBeTruthy();
        expect(screen.getByRole('group', { name: `sectionNames.${dressCode.type}` })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        expect(await screen.findByRole('button', { name: 'edit' })).toBeTruthy();
    });

    it("draws a place for every block's tools while editing, and nowhere once done", async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules: SMD_RSVP });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        await screen.findByRole('group', { name: 'sectionNames.feedCover' }, LAZY_LOOK);
        for (const type of [dressCode.type, 'feedRsvp']) {
            const group = screen.getByRole('group', { name: `sectionNames.${type}` });
            expect(group.querySelector('[data-feed-block-tools]')).toBeTruthy();
        }
        // The details block isn't drawn, so there is nothing to edit.
        expect(screen.queryByRole('group', { name: 'sectionNames.feedDetails' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        await screen.findByRole('button', { name: 'edit' });
        expect(document.querySelector('[data-feed-block-tools]')).toBeNull();
    });

    it('gives the selected cover no eye and no name on screen', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const cover = await screen.findByRole('group', { name: 'sectionNames.feedCover' }, LAZY_LOOK);
        fireEvent.click(cover);
        expect(within(cover).queryByRole('button', { name: 'hide' })).toBeNull();
        expect(within(cover).queryByText('sectionNames.feedCover')).toBeNull();
    });

    it('hides a block and saves the layout with its revision', async () => {
        api.put.mockResolvedValue({ revision: 2, updatedAt: '2026-11-22T10:00:00Z' });
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD_RSVP });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const rsvp = await screen.findByRole('group', { name: 'sectionNames.feedRsvp' }, LAZY_LOOK);
        fireEvent.click(rsvp);
        fireEvent.click(within(rsvp).getByRole('button', { name: 'hide' }));
        expect(within(rsvp).getByText('hidden')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'save' }));
        await waitFor(() => expect(api.put).toHaveBeenCalledOnce());
        const [, body] = api.put.mock.calls[0];
        expect(body.revision).toBe(1);
        expect(body.document.sections.find((section: InvitationSection) => section.type === 'feedRsvp').visible).toBe(false);
    });

    it('previews the unsaved feed as guests will see it, then brings the tools back', async () => {
        const modules = SMD_RSVP;
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules, startAt: '2099-06-01T15:00:00Z' });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const dress = await screen.findByRole('group', { name: `sectionNames.${dressCode.type}` }, LAZY_LOOK);
        expect(within(dress).getByText('Καλοκαιρινό')).toBeTruthy();
        openSettings(dress);
        expect(await screen.findByRole('dialog', { name: `sectionNames.${dressCode.type}` })).toBeTruthy();
        fireEvent.click(within(dress).getByRole('button', { name: 'hide' }));

        // Everything open closes; hidden sections, tools and the editing bar go.
        fireEvent.click(screen.getByRole('button', { name: 'preview' }));
        expect(screen.queryByRole('group')).toBeNull();
        expect(document.querySelector('[data-feed-block-tools]')).toBeNull();
        expect(screen.queryByRole('navigation', { name: 'bar' })).toBeNull();
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(screen.queryByText('Καλοκαιρινό')).toBeNull();
        expect(screen.getByRole('button', { name: 'cancel' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'save' })).toBeTruthy();
        expect(api.put).not.toHaveBeenCalled();

        // Back, with the change still held.
        fireEvent.click(screen.getByRole('button', { name: 'edit' }));
        const again = screen.getByRole('group', { name: `sectionNames.${dressCode.type}` });
        expect(within(again).getByText('hidden')).toBeTruthy();
    });

    it('asks before Cancel drops changes', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD_RSVP });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const rsvp = await screen.findByRole('group', { name: 'sectionNames.feedRsvp' }, LAZY_LOOK);
        fireEvent.click(rsvp);
        fireEvent.click(within(rsvp).getByRole('button', { name: 'hide' }));
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        expect(await screen.findByText('leaveTitle')).toBeTruthy();
    });

    it('opens nothing when a block is tapped (KAN-329)', async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules: SMD });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        fireEvent.click(await screen.findByRole('group', { name: 'sectionNames.feedCover' }, LAZY_LOOK));
        fireEvent.click(screen.getByRole('group', { name: `sectionNames.${dressCode.type}` }));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it("opens the selected block's settings from the bar, and moves them to the next block tapped", async () => {
        renderFeed(null, { flag: true, layout: savedLayout(dressCode), isHost: true, modules: SMD });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const cover = await screen.findByRole('group', { name: 'sectionNames.feedCover' }, LAZY_LOOK);
        openSettings(cover);
        expect(await screen.findByRole('dialog', { name: 'sectionNames.feedCover' })).toBeTruthy();
        fireEvent.click(screen.getByRole('group', { name: `sectionNames.${dressCode.type}` }));
        expect(await screen.findByRole('dialog', { name: `sectionNames.${dressCode.type}` })).toBeTruthy();
        expect(screen.queryByRole('dialog', { name: 'sectionNames.feedCover' })).toBeNull();
        expect(screen.getByRole('group', { name: `sectionNames.${dressCode.type}` })).toHaveAttribute('aria-current', 'true');
        expect(cover).not.toHaveAttribute('aria-current');
    });

    it("keeps the tools from opening the block's settings", async () => {
        renderFeed(null, { flag: true, layout: savedLayout(), isHost: true, modules: SMD_RSVP });
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const rsvp = await screen.findByRole('group', { name: 'sectionNames.feedRsvp' }, LAZY_LOOK);
        fireEvent.click(rsvp);
        fireEvent.click(within(rsvp).getByRole('button', { name: 'hide' }));
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});

describe('FeedPageContent on a Save my date theme', { timeout: 15_000 }, () => {
    afterEach(() => publishFeedPageTheme('feed', null));
    const themed: FeedLayoutDto = {
        ...savedLayout(),
        themeSlug: 'olive',
        document: { ...defaultFeedLayout(), themeId: 'olive' },
        design: SAMPLE_THEME,
        imageUrls: { 'm-content': 'https://media.test/content.jpg' },
    };

    it("puts the theme's painted background behind the whole page (KAN-329)", () => {
        renderFeed(null, { flag: true, layout: themed });
        expect(feedPageThemeFor(feedPageThemeSnapshot(), 'e-1')?.backdrop).toMatchObject({
            color: '#efe7ec',
            image: { desktop: 'https://media.test/content.jpg', mobile: 'https://media.test/content.jpg' },
        });
    });

    it('draws the stories row on the page wherever the page draws a backdrop, and on its own colour elsewhere', () => {
        const { container } = renderFeed(null, { flag: true, layout: themed, stories: true });
        const row = container.querySelector('#stories')?.className ?? '';
        expect(row).toContain('bg-event/90');
        expect(row).toContain('[.feed-backdrop_&]:bg-transparent');
        expect(row).toContain('[.feed-backdrop_&]:backdrop-blur-none');
    });
});

describe('FeedPageContent end of the feed', () => {
    const room = () => document.querySelector('#posts > div')?.className ?? '';
    const post = { id: 'p1', type: 'TEXT', author: { memberId: 'm1' } };

    it('leaves nothing below a last post', () => {
        renderFeed(null, { posts: true, feedPosts: [post] });
        expect(room()).toContain('-mb-[');
        expect(room()).not.toContain('pb-24');
    });

    it('keeps room below while more posts load, a music card or an empty feed', () => {
        for (const options of [{ feedPosts: [post], hasNextPage: true }, { feedPosts: [{ ...post, type: 'PLAYLIST', author: null }] }, {}]) {
            const { unmount } = renderFeed(null, { posts: true, ...options });
            expect(room()).toContain('pb-24');
            unmount();
        }
    });
});

describe('FeedPageContent graduates top', { timeout: 15_000 }, () => {
    const graduation = {
        flag: true,
        layout: savedLayout(),
        isHost: true,
        modules: SMD_RSVP,
        startAt: '2099-06-01T15:00:00Z',
        eventType: 'GRADUATION',
    };
    const tiles = () => document.querySelectorAll('[data-graduate-tile]');

    it("starts edit mode on the cover's settings from the host's empty top", async () => {
        renderFeed(null, graduation);
        fireEvent.click(await screen.findByRole('button', { name: 'addGraduate' }));
        const sheet = await screen.findByRole('dialog', {}, LAZY_LOOK);
        expect(within(sheet).getByRole('heading', { name: 'sectionNames.graduates' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'cancel' })).toBeTruthy();
    });

    it('switches to the Invitation first when the empty top is pressed on Social Feed (KAN-344)', async () => {
        renderFeed(null, { ...graduation, startAt: '2020-06-01T15:00:00Z' });
        expect(await screen.findByRole('button', { name: 'socialFeed' }, LAZY_LOOK)).toBeTruthy();
        fireEvent.click(await screen.findByRole('button', { name: 'addGraduate' }));
        await screen.findByRole('dialog', {}, LAZY_LOOK);
        expect(screen.getByRole('button', { name: 'cancel' })).toBeTruthy();
        expect(screen.queryByTestId('header')).toBeNull();
        expect(screen.getByTestId('footer')).toBeTruthy();
    });

    it("shows a graduate just added in edit mode as a blank tile, open in the cover's settings", async () => {
        renderFeed(null, graduation);
        fireEvent.click(await screen.findByRole('button', { name: 'edit' }));
        const cover = await screen.findByRole('group', { name: 'sectionNames.feedCover' }, LAZY_LOOK);
        expect(screen.queryByRole('dialog')).toBeNull();
        fireEvent.click(within(cover).getByRole('button', { name: 'addGraduate' }));

        await waitFor(() => expect(tiles()).toHaveLength(1));
        expect(within(cover).queryByRole('button', { name: 'addGraduate' })).toBeNull();
        const sheet = await screen.findByRole('dialog');
        expect(within(sheet).getByRole('textbox', { name: 'name' })).toHaveValue('');
        expect(within(sheet).getByRole('button', { name: 'addFunFact' })).toBeTruthy();
    });
});
