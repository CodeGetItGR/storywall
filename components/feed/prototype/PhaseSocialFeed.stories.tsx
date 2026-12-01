import '@/components/event/feedBackdrop.css';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import type { CSSProperties, ReactNode } from 'react';
import { fn, userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { guestAuthor, storyAuthor, storyComment, storyEvent, storyMedia, storyPost, storySession, storyStory } from '@/.storybook/fixtures';
import { STORY_THEME } from '@/.storybook/invitation';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { FeedBackdropLayer } from '@/components/event/FeedBackdropLayer';
import type { FeedMosaicTile } from '@/components/feed/modules/FeedGalleryMosaic';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { eventThemeStyle } from '@/lib/eventTheme';
import { withPartnerCards } from '@/lib/feed/partnerBranding';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { feedBackdropClassName, feedBackdropStyle, feedPageBackdrop } from '@/lib/feedPageBackdrop';
import { feedPageTheme } from '@/lib/feedPageTheme';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { pageToneProps, pageToneStyle } from '@/lib/pageTone';
import { cn } from '@/lib/utils';

import type { PhaseCardData } from './PhaseCard';
import { PhaseSocialFeed } from './PhaseSocialFeed';

// KAN-320 step 1: a prototype for the owner's review, not the app's feed. A wedding on the staging preview's theme,
// with photos, a schedule, places and RSVP. The story clock is 2026-06-15 15:00 in Athens: each phase moves the
// wedding's date around it. All wording is a placeholder.

const W = '/landing/qr-wedding';

// The host's sections in their order (☰), on the staging preview's theme with a light picture repeating down the page.
const sample = (type: SectionType) => ({ ...(SAMPLE_SECTIONS[type] as InvitationSection), id: `s-${type}` }) as InvitationSection;
const base = defaultFeedLayout();
const cover = base.sections.find((section) => section.type === 'feedCover') as InvitationSection;
const feedRsvp = base.sections.find((section) => section.type === 'feedRsvp') as InvitationSection;
const HOST_SECTIONS: InvitationSection[] = [
    sample('coupleNames'),
    sample('invitation'),
    sample('program'),
    sample('locations'),
    sample('dressCode'),
    sample('accommodation'),
    sample('gift'),
    sample('faq'),
    feedRsvp,
    feedModuleSection('gallery', () => 's-gallery'),
    feedModuleSection('wishbook', () => 's-wishbook'),
];
const LAYOUT: InvitationDocument = { ...base, themeId: 'story-theme', sections: [cover, ...HOST_SECTIONS] };
const THEME: ThemeDesign = {
    ...STORY_THEME,
    backgrounds: { ...STORY_THEME.backgrounds, content: { desktop: { mediaId: 'page-light' }, mode: 'repeat', stableRepeat: true } },
};
const media = (id: string) => (id === 'page-light' ? '/storybook-assets/light-photo.jpg' : undefined);
const PAGE = feedPageTheme(null, undefined, feedPageBackdrop(LAYOUT, THEME, media));

// The page's backdrop as EventThemeScope draws it.
function Scope({ children }: { children: ReactNode }) {
    const { backdrop = null, cardColor, tone } = PAGE;
    const style = {
        ...eventThemeStyle(PAGE.theme?.backgroundColor, { cardColor, toned: Boolean(tone) }),
        ...feedBackdropStyle(backdrop),
        ...pageToneStyle(tone),
    } as CSSProperties;
    return (
        <div data-event-scope="" {...pageToneProps(tone)} className={cn(feedBackdropClassName(backdrop), 'min-h-full bg-event')} style={style}>
            {backdrop?.fixed && <FeedBackdropLayer />}
            <div className="feed-backdrop-content">{children}</div>
        </div>
    );
}

// The wedding on each side of the story clock.
const COVER = storyMedia('m-cover', { mediaUrl: `${W}/hero-post-newlyweds.webp` });
const PLACES = { locationName: 'Agios Nikolaos church', mapsUrl: 'https://maps.example.com/church' };

function wedding(startAt: string, endAt: string, sessions: ReturnType<typeof storySession>[]): EventDetailResponseDto {
    const event = storyEvent({
        coverMedia: COVER,
        sessions,
        location: { name: 'Santorini', address: 'Oia, Santorini', mapsUrl: 'https://maps.example.com/oia' },
    });
    return { ...event, schedule: { ...event.schedule, startAt, endAt } };
}

const BEFORE = wedding('2026-07-04T15:00:00Z', '2026-07-05T00:00:00Z', [
    storySession({ ...PLACES, startAt: '2026-07-04T15:00:00Z' }),
    storySession({
        id: 's-dinner',
        title: 'Dinner & party',
        startAt: '2026-07-04T17:30:00Z',
        locationName: 'Ktima Orizontes',
        isMain: false,
        isSecondary: true,
        displayOrder: 1,
    }),
]);
// Today, around 15:00 in Athens: the ceremony is over, lunch is on, the party is next.
const ON_THE_DAY = wedding('2026-06-15T08:00:00Z', '2026-06-15T23:00:00Z', [
    storySession({ ...PLACES, startAt: '2026-06-15T08:00:00Z', endAt: '2026-06-15T09:30:00Z' }),
    storySession({
        id: 's-lunch',
        title: 'Lunch by the sea',
        startAt: '2026-06-15T11:00:00Z',
        endAt: '2026-06-15T13:30:00Z',
        locationName: 'Ktima Orizontes',
        displayOrder: 1,
        isMain: false,
    }),
    storySession({ id: 's-party', title: 'Party', startAt: '2026-06-15T17:00:00Z', locationName: 'Ktima Orizontes', displayOrder: 2, isMain: false }),
]);
const ON_THE_DAY_NO_SCHEDULE = { ...ON_THE_DAY, sessions: [] };
// Yesterday: "After" started at 06:00 this morning.
const AFTER = wedding('2026-06-14T14:00:00Z', '2026-06-14T23:00:00Z', [storySession({ ...PLACES, startAt: '2026-06-14T14:00:00Z' })]);

// What the cards show besides the event: the host's photo prompt, the gallery and the guest's wishes.
const tile = (id: string, file: string): FeedMosaicTile => ({
    id,
    mediaUrl: `${W}/${file}`,
    mediaType: 'IMAGE',
    status: 'READY',
    thumbnailUrl: null,
});
const CARD_DATA: PhaseCardData = {
    promptText: 'Show us the first dance!',
    photos: [tile('p1', 'guest-photo-first-dance.webp'), tile('p2', 'gallery-party.webp'), tile('p3', 'gallery-tender-moment.webp')],
    morePhotos: 46,
    wishes: [],
    upload: { onFiles: fn(), uploading: false, notice: null, accept: 'image/*,video/*', frame: null },
};

// Guests' posts with real-looking photos, reactions and comments.
const sofia = storyAuthor({ memberId: 'mem-sofia', displayName: 'Sofia Ioannou', role: 'ATTENDEE', avatarUrl: '/images/post-tux.png' });
const anna = storyAuthor({ memberId: 'mem-anna', displayName: 'Anna Vlachou', role: 'ATTENDEE', avatarUrl: '/images/couple-hero.png' });
const POSTS = [
    storyPost({
        id: 'p-arrive',
        author: sofia,
        content: 'Here they come! 🥂',
        media: [storyMedia('pm1', { mediaUrl: `${W}/guest-photo-newlyweds-arrive.webp` })],
        reactionCount: 24,
        reactionCounts: { LOVE: 18, WOW: 6 },
        commentCount: 3,
        recentComments: [storyComment('c1', { content: 'So beautiful!' })],
    }),
    storyPost({
        id: 'p-ceremony',
        author: guestAuthor,
        content: 'Best seats in the church.',
        media: [
            storyMedia('pm2', { mediaUrl: `${W}/guest-photo-ceremony.webp` }),
            storyMedia('pm3', { mediaUrl: `${W}/gallery-bride-portrait.webp` }),
        ],
        reactionCount: 11,
        reactionCounts: { LOVE: 11 },
    }),
    storyPost({ id: 'p-text', author: anna, type: 'TEXT', media: [], content: 'Can’t wait to dance tonight! 💃' }),
    storyPost({ id: 'p-dance', author: anna, content: '', media: [storyMedia('pm4', { mediaUrl: `${W}/guest-photo-reception-dancing.webp` })] }),
];
const ITEMS = withPartnerCards(POSTS, null);
const STORIES = [storyAuthor(), sofia, guestAuthor, anna].map((author, index) =>
    storyStory(`story-${index}`, author, { viewedByCurrentUser: index > 1 }),
);

const meta = {
    title: 'Feed/Prototype/KAN-320 Social Feed',
    component: PhaseSocialFeed,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', nextjs: { navigation: { pathname: '/events/evt-story/feed' } }, app: { event: BEFORE } },
    args: {
        event: BEFORE,
        phase: 'before',
        card: 'rsvp',
        cardData: CARD_DATA,
        sections: HOST_SECTIONS,
        items: ITEMS,
        signedOut: false,
        desktop: 'row',
        Scope,
        joinHref: '/q/story-token',
    },
    beforeEach({ msw }) {
        msw.use(http.get('*/api/events/:eventId/stories', () => HttpResponse.json(STORIES)));
    },
} satisfies Meta<typeof PhaseSocialFeed>;

export default meta;
type Story = StoryObj<typeof meta>;

// Before: the guest hasn't replied, so the card asks for their RSVP. Bar: RSVP, Add to calendar.
export const Before: Story = {};

// Fallback: the guest already replied and the header has the countdown, so the card falls through to the schedule.
export const BeforeReplied: Story = { args: { card: 'schedule' } };

// On the day: what's on now and next. Bar: Add photo, Leave a wish.
export const OnTheDay: Story = { args: { event: ON_THE_DAY, phase: 'day', card: 'nowNext' }, parameters: { app: { event: ON_THE_DAY } } };

// Fallback: no schedule, so the card falls through to the host's photo prompt.
export const OnTheDayNoSchedule: Story = {
    args: { event: ON_THE_DAY_NO_SCHEDULE, phase: 'day', card: 'photoPrompt' },
    parameters: { app: { event: ON_THE_DAY_NO_SCHEDULE } },
};

// After: the gallery. Bar: Leave a wish, Add photo.
export const After: Story = { args: { event: AFTER, phase: 'after', card: 'gallery' }, parameters: { app: { event: AFTER } } };

// Fallback: no photos yet, so the card falls through to the wishbook.
export const AfterNoPhotos: Story = {
    args: { event: AFTER, phase: 'after', card: 'wishbook', cardData: { ...CARD_DATA, photos: [] } },
    parameters: { app: { event: AFTER } },
};

// ☰ on a phone: every section in the host's order.
export const SectionsSheet: Story = {
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
    async play({ canvasElement, globals }) {
        const bar = within(canvasElement).getByTestId('phase-bar-float');
        await userEvent.click(within(bar).getByRole('button', { name: copyFor(globals).MobileTabBar.menu }));
        await waitForOpen('dialog');
    },
};

// Desktop option 1: the same list from the Sections button in the row under the card.
export const SectionsSheetDesktop: Story = {
    tags: ['visual-desktop-only'],
    globals: { viewport: { value: 'desktop' } },
    async play({ canvasElement, globals }) {
        const row = within(canvasElement).getByTestId('phase-bar-row');
        await userEvent.click(within(row).getByRole('button', { name: copyFor(globals).LiteHome.tabsLabel }));
        await waitForOpen('dialog');
    },
};

// Signed out: the same card and bar, no stories or composer, the posts behind the lock. RSVP works without an account.
const signedOut: Pick<Story, 'parameters'> = { parameters: { app: { user: null, member: null } } };
export const SignedOut: Story = { ...signedOut, args: { signedOut: true } };

// Signed out on the day: Add photo needs an account, so it opens the join step.
export const SignedOutJoin: Story = {
    parameters: { app: { user: null, member: null, event: ON_THE_DAY } },
    args: { event: ON_THE_DAY, phase: 'day', card: 'nowNext', signedOut: true },
    async play({ canvasElement, globals }) {
        const desktop = window.innerWidth >= 768;
        const bar = within(canvasElement).getByTestId(desktop ? 'phase-bar-row' : 'phase-bar-float');
        await userEvent.click(within(bar).getByText(copyFor(globals).FeedEditor.addPhoto));
        await waitForOpen('dialog');
    },
};

// Desktop option 2: no bar; the actions and the sections live in the right panel.
const panel: Pick<Story, 'tags' | 'globals'> = { tags: ['visual-desktop-only'], globals: { viewport: { value: 'desktop' } } };
export const PanelBefore: Story = { ...panel, args: { desktop: 'panel' } };
export const PanelOnTheDay: Story = { ...panel, ...OnTheDay, args: { ...OnTheDay.args, desktop: 'panel' } };
export const PanelAfter: Story = { ...panel, ...After, args: { ...After.args, desktop: 'panel' } };
export const PanelSignedOut: Story = { ...panel, ...SignedOut, args: { signedOut: true, desktop: 'panel' } };

// Phones, the bar in place of the tab bar: Home and the account join the bar; Playlist and Tools move into ☰.
const barNav: Pick<Story, 'tags' | 'globals'> = { tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };
export const BarNavBefore: Story = { ...barNav, args: { phoneNav: 'bar' } };
export const BarNavBeforeReplied: Story = { ...barNav, args: { ...BeforeReplied.args, phoneNav: 'bar' } };
export const BarNavOnTheDay: Story = { ...barNav, parameters: OnTheDay.parameters, args: { ...OnTheDay.args, phoneNav: 'bar' } };
export const BarNavAfter: Story = { ...barNav, parameters: After.parameters, args: { ...After.args, phoneNav: 'bar' } };
export const BarNavSectionsSheet: Story = { ...barNav, args: { phoneNav: 'bar' }, play: SectionsSheet.play };
