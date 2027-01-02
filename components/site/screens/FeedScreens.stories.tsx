import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { useLocale } from 'next-intl';
import { type ReactNode, useMemo } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { asGuest, sampleFeed, sampleVendors } from '@/.storybook/siteScreens/sampleEvent';
import { localeOf, SiteScreen, withLocalizedApp } from '@/.storybook/siteScreens/screen';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { ComposerCard } from '@/components/feed/ComposerCard';
import { Countdown } from '@/components/feed/Countdown';
import { EventInfo } from '@/components/feed/EventInfo';
import { Header } from '@/components/feed/Header';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { PostCard } from '@/components/feed/PostCard';
import { StoriesRow } from '@/components/feed/StoriesRow';
import { FeedTopBar } from '@/components/feed/topBar/FeedTopBar';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { usePublishFeedBar } from '@/hooks/useFeedBar';
import type { Locale } from '@/i18n/config';
import { useActiveEvent } from '@/providers/EventProvider';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

// The Social Feed screens of the landing pages: the designer's five (LandingSocialFeedHero), with today's bar under the
// cover, and the open "+" menu. scripts/site-screens/capture.ts saves them.

const noop = () => undefined;

const useFeed = () => sampleFeed(useLocale() as Locale);

const FeedHeader = () => <Header modeSwitch={<FeedModeSwitch mode="feed" onSelect={noop} />} />;

// Everything above the posts, in the feed page's order (FeedPageContent).
function FeedTop() {
    const event = useActiveEvent();
    if (!event?.schedule.startAt) return null;
    const start = Date.parse(event.schedule.startAt);
    return (
        <>
            {/* Header */}
            <div data-scroll-stop="top">
                <FeedHeader />
            </div>
            {/* Cover */}
            <FeedCoverBlock event={event} isHost={false} wishlist={false} />
            {/* Countdown and quick actions */}
            <div data-top-bar="">
                <FeedTopBar event={event} isHost={false} countdown={<Countdown eventId={event.id} time={start} />} />
            </div>
            {/* Stories */}
            <div data-scroll-stop="stories">
                <StoriesRow eventId={event.id} onOpenStoryAction={noop} />
            </div>
            {/* Date and place */}
            <EventInfo date={start} place={event.location?.name ?? ''} className="mt-1 w-full px-4" onDateClick={noop} placeHref="#" />
            {/* Composer */}
            <div className="mt-4 flex flex-col">
                <ComposerCard />
            </div>
        </>
    );
}

// The phone bar as the feed publishes it for a guest who hasn't replied yet.
function FeedBar() {
    const event = useActiveEvent();
    const eventId = event?.id ?? '';
    const bar = useMemo(
        () => ({
            eventId,
            eventType: 'WEDDING' as const,
            main: { step: 'rsvp' as const, href: `/events/${eventId}/tools/rsvp`, run: noop },
            middle: { kind: 'compose' as const },
            sections: [],
            showsPlaylist: true,
            onSelectSection: noop,
            desktopSpan: null,
            modeSwitch: null,
        }),
        [eventId],
    );
    usePublishFeedBar(bar);
    return <MobileTabBar />;
}

function TopScreen() {
    const { church } = useFeed();
    return (
        <SiteScreen phone>
            <FeedTop />
            <PostCard post={church} isFirst />
            <FeedBar />
        </SiteScreen>
    );
}

function PostScreen() {
    const { dance, party } = useFeed();
    return (
        <SiteScreen phone>
            <FeedHeader />
            <PostCard post={dance} />
            <PostCard post={party} />
        </SiteScreen>
    );
}

const Stop = ({ name, children }: { name?: string; children: ReactNode }) => <div data-scroll-stop={name}>{children}</div>;

const HOME_STOPS = ['first-post', 'second-post', 'third-post'];

function HomeStrip() {
    const { home } = useFeed();
    return (
        <SiteScreen>
            <FeedTop />
            {home.map((post, index) => (
                <Stop key={post.id} name={HOME_STOPS[index]}>
                    <PostCard post={post} isFirst={index === 0} />
                </Stop>
            ))}
        </SiteScreen>
    );
}

// The new post, and under it what was there before: the page slides the feed from "before" to the top.
function PostsStrip() {
    const { justNow, church, party } = useFeed();
    return (
        <SiteScreen>
            <Stop name="new-post">
                <PostCard post={justNow} isFirst />
            </Stop>
            <Stop name="before">
                <PostCard post={church} />
            </Stop>
            <PostCard post={party} />
        </SiteScreen>
    );
}

// The bar alone: the page lays it over a strip that scrolls under it. `whole` keeps the whole phone, which the open menu darkens.
const BarScreen = ({ whole = false }: { whole?: boolean }) => (
    <div className="relative h-svh">
        <div data-site-screen="" className={whole ? 'absolute inset-0' : 'absolute inset-x-0 bottom-0 h-24'} />
        <FeedBar />
    </div>
);

// The quick actions fade at an edge with more of them past it. On a busy computer the row can keep a fade it measured
// before its icons had their size, so it is asked to measure again until all three show in full.
const topBarSettled: Story['play'] = ({ canvasElement }) =>
    waitFor(
        async () => {
            const row = canvasElement.querySelector<HTMLElement>('[data-top-bar] ul');
            row?.dispatchEvent(new Event('scroll'));
            await expect(row?.children).toHaveLength(3);
            await expect(row?.style.maskImage).toBe('');
        },
        { timeout: 10_000 },
    );

const meta = {
    title: 'Site/Screens/Feed',
    component: TopScreen,
    globals: { viewport: { value: 'mobile' } },
    parameters: { layout: 'fullscreen', nextjs: { navigation: { pathname: '/events/evt-story/feed' } } },
    decorators: [
        (Story) => (
            <FeedEditorFlagProvider enabled>
                <Story />
            </FeedEditorFlagProvider>
        ),
        withLocalizedApp(asGuest),
    ],
    beforeEach({ msw, globals }) {
        msw.use(
            http.get('*/api/events/:eventId/stories', () => HttpResponse.json(sampleFeed(localeOf(globals)).stories)),
            http.get('*/api/events/:eventId/vendors', () => HttpResponse.json(sampleVendors)),
            http.get('*/api/events/:eventId/vendors/me', () => HttpResponse.json({ status: 404 }, { status: 404 })),
        );
    },
} satisfies Meta<typeof TopScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

// The front phone: the top of the feed.
export const TopOfFeed: Story = { tags: ['visual-mobile-only'], play: topBarSettled };

// The back phone: a post with its reactions and comments.
export const PostWithComments: Story = { tags: ['visual-mobile-only'], render: () => <PostScreen /> };

// The home page's phone: the whole feed as one strip that scrolls between its stops, under the bar below.
export const HomeFeedStrip: Story = { tags: ['visual-mobile-only'], render: () => <HomeStrip />, play: topBarSettled };

export const HomeFeedBar: Story = { tags: ['visual-mobile-only'], render: () => <BarScreen /> };

// The "+" pressed: post, story or song.
export const HomeFeedBarMenu: Story = {
    tags: ['visual-mobile-only'],
    render: () => <BarScreen whole />,
    play: async ({ canvasElement, globals }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: copyFor(globals).MobileTabBar.compose }));
        await waitForOpen('menu');
    },
};

// Lower on the home page: a new post lands above the one the visitor reads.
export const NewPostStrip: Story = { tags: ['visual-mobile-only'], render: () => <PostsStrip /> };
