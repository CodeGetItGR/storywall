import { type DehydratedState, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { createContext, type ReactElement, type ReactNode, useContext } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedLayout } from '@/hooks/useFeedLayout';
import { useHelpProgress } from '@/hooks/useHelpProgress';
import { useInviteShare } from '@/hooks/useInviteShare';
import { useToolsMenuItems } from '@/hooks/useToolsMenuItems';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { makeQueryClient } from '@/lib/queryClient';
import messages from '@/messages/en.json';
import { EventProvider, useActiveEvent } from '@/providers/EventProvider';

import EventLayout from '../../../../layout';
import EventIdLayout from '../../layout';
import ManageLayout from './layout';
import Page from './page';

const mocks = vi.hoisted(() => ({
    resolveServerEventContext: vi.fn(),
    resolveServerEventDetail: vi.fn(),
    showsFeedEditor: vi.fn(),
    answer: vi.fn(),
    // Every read of the backend, whoever makes it.
    server: [] as string[],
    browser: [] as string[],
    search: '',
}));

vi.mock('@/lib/auth/serverEventContext', () => ({
    resolveServerEventContext: mocks.resolveServerEventContext,
    resolveServerEventDetail: mocks.resolveServerEventDetail,
}));
vi.mock('@/lib/api/serverFetch', () => {
    const read = async (path: string) => {
        mocks.server.push(path);
        return mocks.answer(path);
    };
    return { serverGet: read, serverGetOrNull: read };
});
vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    const read = async (path: string) => {
        mocks.browser.push(path);
        return mocks.answer(path);
    };
    return { ...actual, api: { ...actual.api, get: read, publicGet: read } };
});
vi.mock('@/lib/invitation/serverThemeCatalogue', () => ({ fetchHostThemes: async () => [] }));
vi.mock('@/lib/feedEditorRelease', () => ({ showsFeedEditor: mocks.showsFeedEditor }));
vi.mock('@/i18n/serverLocale', () => ({ getServerLocale: async () => 'en' }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true, user: { userId: 'u1', role: 'USER' } }) }));
vi.mock('next/navigation', () => ({
    redirect: vi.fn(),
    usePathname: () => '/events/e1/manage',
    useParams: () => ({ eventId: 'e1' }),
    useSearchParams: () => new URLSearchParams(mocks.search),
    useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
// The event layout's own chrome has nothing to do with these reads.
vi.mock('@/components/memberRoles/MyRoleSheetHost', () => ({ MyRoleSheetHost: () => null }));
vi.mock('@/components/composer/AnnouncementComposerTrigger', () => ({ AnnouncementComposerTrigger: () => null }));
vi.mock('@/components/event/EventLifecycleBanner', () => ({ EventLifecycleBanner: () => null }));
// The page's own readers: the Overview's setup progress and the Theme section's grid.
vi.mock('../PageClient', () => ({
    default: function ManagePage() {
        const event = useActiveEvent();
        return event ? <PageReads event={event} /> : null;
    },
}));

function PageReads({ event }: { event: EventDetailResponseDto }) {
    useHelpProgress({ eventId: event.id, title: '', schedule: event.schedule, location: {} as never, sessions: [], showsDetails: false });
    useFeedLayout(event, { enabled: true });
    return <p>Page</p>;
}

// The phone bar and its menu (MobileTabBar), mounted beside every page and long before a streamed one.
function Frame() {
    const event = useActiveEvent();
    useToolsMenuItems();
    useInviteShare();
    return event ? <FrameFeedReads event={event} /> : null;
}

function FrameFeedReads({ event }: { event: EventDetailResponseDto }) {
    useFeedLayout(event, { enabled: mocks.showsFeedEditor() });
    return null;
}

const event = {
    id: 'e1',
    title: 'Our wedding',
    status: 'ACTIVE',
    eventType: 'WEDDING',
    deletedAt: null,
    createdAt: '2026-01-01T00:00:00Z',
    theme: null,
    sessions: [],
    hosts: [{ id: 'm1', isPrimary: true }],
    schedule: { startAt: '2998-01-01T00:00:00Z', endAt: '2999-01-01T00:00:00Z' },
    modules: ['wishlist', 'theme', 'feed'].map((moduleKey) => ({ moduleKey, isAvailable: true, isEnabled: true })),
};
const membership = { id: 'm1', eventId: 'e1', role: 'HOST' };
const params = Promise.resolve({ eventId: 'e1' });
const SHARED = ['/api/events/e1/gift-account', '/api/events/e1/qr-links', '/api/events/e1/feed-layout'];

function answers(path: string) {
    if (path === '/api/events/e1') return event;
    if (path === '/api/me/events') return [membership];
    if (path === '/api/config') return { eventTypes: [], modules: [], translations: {}, media: {} };
    if (path.endsWith('/gift-account')) return { iban: 'DE89370400440532013000' };
    if (path.endsWith('/feed-layout')) return null;
    return [];
}

const timesAsked = (reads: string[]) => SHARED.map((path) => reads.filter((read) => read === path).length);
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

// Where the streamed page lands; loading.tsx until then.
const Streamed = createContext<ReactNode>(null);
function PageSlot() {
    return useContext(Streamed) ?? <p>Loading</p>;
}

// A full load: the layouts arrive with the frame, the page streams in behind loading.tsx once the frame is running.
async function fullPageLoad(tab?: string) {
    const page = await Page({ params, searchParams: Promise.resolve({ tab }) });
    const manage = await ManageLayout({ params, children: <PageSlot /> });
    const layouts = await EventLayout({ children: await EventIdLayout({ params, children: manage }) });
    const client = makeQueryClient();
    const app = (arrived: ReactNode) => (
        <NextIntlClientProvider locale="en" messages={messages}>
            <QueryClientProvider client={client}>
                <EventProvider>
                    <Streamed.Provider value={arrived}>{layouts}</Streamed.Provider>
                    <Frame />
                </EventProvider>
            </QueryClientProvider>
        </NextIntlClientProvider>
    );

    const { rerender } = render(app(null));
    await settle();
    rerender(app(page));
    await settle();
    expect(screen.getByText('Page')).toBeInTheDocument();
}

async function seeded() {
    const element = (await ManageLayout({ params, children: null })) as ReactElement<{ state: DehydratedState }>;
    return element.props.state.queries.map((query) => query.queryKey.join('/'));
}

describe('ManageLayout', () => {
    beforeEach(() => {
        mocks.server.length = 0;
        mocks.browser.length = 0;
        mocks.search = '';
        mocks.answer.mockReset().mockImplementation(answers);
        mocks.showsFeedEditor.mockReset().mockReturnValue(true);
        mocks.resolveServerEventContext
            .mockReset()
            .mockResolvedValue({ accessToken: 'token-1', memberships: [membership], activeEventId: 'e1', isHost: true });
        mocks.resolveServerEventDetail.mockReset().mockResolvedValue(event);
    });
    afterEach(cleanup);

    it.each([undefined, 'theme', 'members'])('asks for the gift account, share links and feed layout once on a full load (tab: %s)', async (tab) => {
        mocks.search = tab ? `tab=${tab}` : '';
        await fullPageLoad(tab);

        expect(timesAsked([...mocks.server, ...mocks.browser])).toEqual([1, 1, 1]);
        expect(timesAsked(mocks.browser)).toEqual([0, 0, 0]);
    });

    it('leaves all three to the browser when nothing was preloaded (an in-app navigation)', async () => {
        mocks.resolveServerEventContext.mockResolvedValue(null);
        mocks.resolveServerEventDetail.mockResolvedValue(null);
        await fullPageLoad();

        expect(timesAsked(mocks.server)).toEqual([0, 0, 0]);
        expect(timesAsked(mocks.browser)).toEqual([1, 1, 1]);
    });

    it('seeds each on its own when another fails', async () => {
        mocks.answer.mockImplementation((path: string) =>
            path.endsWith('/qr-links') ? Promise.reject(new Error('Server prefetch failed')) : answers(path),
        );

        expect(await seeded()).toEqual(['events/e1/gift-account', 'events/e1/feed-layout']);
    });

    it.each([
        [
            'a guest',
            () => mocks.resolveServerEventContext.mockResolvedValue({ accessToken: 't', memberships: [], activeEventId: 'e1', isHost: false }),
        ],
        ['a draft event', () => mocks.resolveServerEventDetail.mockResolvedValue({ ...event, status: 'DRAFT' })],
        ['a deleted event', () => mocks.resolveServerEventDetail.mockResolvedValue({ ...event, deletedAt: '2026-09-01T00:00:00Z' })],
        ['a suspended event', () => mocks.resolveServerEventDetail.mockResolvedValue({ ...event, suspended: true })],
    ])('asks for nothing on %s', async (_, arrange) => {
        arrange();

        expect(await seeded()).toEqual([]);
        expect(mocks.server).toEqual([]);
    });

    it('skips the gift account without the wishlist module', async () => {
        mocks.resolveServerEventDetail.mockResolvedValue({ ...event, modules: event.modules.filter((module) => module.moduleKey !== 'wishlist') });

        expect(await seeded()).toEqual(['events/e1/qr-links', 'events/e1/feed-layout']);
    });

    it('skips the feed layout while the feed editor is off, and on a lite event, whose bar has no feed', async () => {
        mocks.showsFeedEditor.mockReturnValue(false);
        expect(await seeded()).toEqual(['events/e1/gift-account', 'events/e1/qr-links']);

        mocks.showsFeedEditor.mockReturnValue(true);
        mocks.resolveServerEventDetail.mockResolvedValue({ ...event, capabilities: { kind: 'LITE' } });
        expect(await seeded()).toEqual(['events/e1/gift-account', 'events/e1/qr-links']);
    });
});
