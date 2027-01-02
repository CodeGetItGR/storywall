import '@/components/event/feedBackdrop.css';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { type CSSProperties, type ReactNode, useMemo } from 'react';
import { within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { storyEvent, storyHostMember, storyModules, storyPhotos, storyPost } from '@/.storybook/fixtures';
import { hostPanelHandlers } from '@/.storybook/handlers';
import { STORY_THEME } from '@/.storybook/invitation';
import { stagingSlot, stagingThemeMedia } from '@/.storybook/stagingThemes';
import { FeedBackdropLayer } from '@/components/event/FeedBackdropLayer';
import { Countdown } from '@/components/feed/Countdown';
import { EventInfo } from '@/components/feed/EventInfo';
import { FeedPostList } from '@/components/feed/FeedPostList';
import { Header } from '@/components/feed/Header';
import { InvitationFooter } from '@/components/feed/InvitationFooter';
import { FeedInvitationTopRow } from '@/components/feed/layout/FeedInvitationTopRow';
import { FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { PostCard } from '@/components/feed/PostCard';
import { FeedTopBar } from '@/components/feed/topBar/FeedTopBar';
import { RightContextPanel } from '@/components/layout/RightContextPanel';
import { usePublishFeedBar } from '@/hooks/useFeedBar';
import type { FeedTopView } from '@/hooks/useFeedTop';
import { eventThemeStyle } from '@/lib/eventTheme';
import { withPartnerCards } from '@/lib/feed/partnerBranding';
import type { FeedBar } from '@/lib/feedBar';
import { defaultFeedLayout, feedFrame } from '@/lib/feedLayout';
import type { FeedMode, FeedPageMode } from '@/lib/feedMode';
import { feedBackdropClassName, feedBackdropStyle, feedBackdropSurface, feedPageBackdrop } from '@/lib/feedPageBackdrop';
import { type FeedPageTheme, feedPageTheme } from '@/lib/feedPageTheme';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import type { InvitationDocument } from '@/lib/invitation/document';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import { buildRenderContext, onPageBackdrop } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { pageToneProps, pageToneStyle } from '@/lib/pageTone';
import { cn } from '@/lib/utils';

// Stand-ins for today's feed blocks; their own stories cover how they look.
const Box = ({ label }: { label: string }) => <div className="on-page mx-4 my-3 p-4 text-sm text-ink">{label}</div>;

// Themes with pictures: the theme's content picture runs behind the whole page (KAN-329).
const LIGHT: ThemeDesign = {
    ...STORY_THEME,
    backgrounds: { ...STORY_THEME.backgrounds, content: { ...stagingSlot('wedding-001-content', 'repeat'), stableRepeat: true } },
};
// Different top and content images: the page shows the content one; sections sit on it.
const TWO_IMAGES: ThemeDesign = {
    ...STORY_THEME,
    backgrounds: {
        ...STORY_THEME.backgrounds,
        top: stagingSlot('wedding-005-top'),
        content: { ...stagingSlot('wedding-001-content', 'repeat'), stableRepeat: true },
    },
};
// A dark colour with a dark picture, fixed to the screen: light text on it.
const DARK: ThemeDesign = {
    ...STORY_THEME,
    colors: { ...STORY_THEME.colors, secondary: '#2F2B2D' },
    backgrounds: { ...STORY_THEME.backgrounds, content: stagingSlot('wedding-005-content') },
};
const SOLID: ThemeDesign = {
    ...STORY_THEME,
    colors: { ...STORY_THEME.colors, secondary: '#dfe9e4' },
    backgrounds: { ...STORY_THEME.backgrounds, content: { mode: 'cover', stableRepeat: false } },
};
const media = stagingThemeMedia;
// How light DARK's picture is, as the backend measures it.
const pageTones = new Map([[DARK, { mean: 0.12, dark: 0.11, light: 0.15 }]]);

const autoDressCode = {
    ...(SAMPLE_SECTIONS.dressCode as InvitationSection),
    id: 'dress',
    style: { ...SAMPLE_SECTIONS.dressCode.style, background: { kind: 'theme', slot: 'auto' } },
} as InvitationSection;

const base = defaultFeedLayout();
const AUTO_LAYOUT: InvitationDocument = { ...base, themeId: 'story-theme', sections: [...base.sections, autoDressCode] };

// The layout right after the host picks a theme whose own sections name the top or content image.
const withSlot = (section: InvitationSection, slot: 'top' | 'content') =>
    ({ ...section, style: { ...section.style, background: { kind: 'theme', slot } } }) as InvitationSection;
const faq = { ...(SAMPLE_SECTIONS.faq as InvitationSection), id: 'faq' } as InvitationSection;
const PICKED_LAYOUT = planFeedThemeSwitch(
    { ...base, sections: [...base.sections, faq] },
    {
        document: {
            ...base,
            themeId: 'story-theme',
            sections: [
                withSlot(SAMPLE_SECTIONS.top as InvitationSection, 'top'),
                withSlot(SAMPLE_SECTIONS.invitation as InvitationSection, 'content'),
                withSlot(SAMPLE_SECTIONS.faq as InvitationSection, 'top'),
                withSlot(SAMPLE_SECTIONS.rsvp as InvitationSection, 'top'),
            ],
        },
        theme: TWO_IMAGES,
        imageIds: new Set(),
    },
    new Set(),
);

// The whole page in one colour: no theme's backdrop.
const inColor = (color: string, document = AUTO_LAYOUT): InvitationDocument => ({
    ...document,
    overrides: { ...document.overrides, backgroundColor: color },
});

// Sections with fills of their own inside: FAQ, RSVP, gift, programme and accommodation.
const FILLED_LAYOUT: InvitationDocument = {
    ...AUTO_LAYOUT,
    sections: [
        ...base.sections,
        ...(['faq', 'rsvp', 'gift', 'programIcons', 'accommodation'] as const).map(
            (type) =>
                ({
                    ...SAMPLE_SECTIONS[type],
                    // No colours of the host's own: they stay as picked on any page.
                    data: { ...SAMPLE_SECTIONS[type].data, faqStyle: undefined, programStyle: undefined },
                    id: type,
                }) as unknown as InvitationSection,
        ),
    ],
};

function pageOf({ theme, document = AUTO_LAYOUT }: PageProps): FeedPageTheme {
    const backdrop = feedPageBackdrop(document, theme, media, pageTones.get(theme));
    return feedPageTheme(null, document.overrides.backgroundColor, backdrop);
}

type PageProps = {
    theme: ThemeDesign;
    document?: InvitationDocument;
    children?: ReactNode;
    whole?: boolean;
    mode?: FeedPageMode;
    // The countdown and quick actions above the stories, and the date and place row under them.
    bar?: boolean;
};

const barEvent = storyEvent({ uploadToken: 'up-story', modules: storyModules(['posts', 'stories', 'gallery', 'wishbook']) });

function FeedColumn({ theme, document = AUTO_LAYOUT, children, mode, bar = false }: PageProps) {
    const backdrop = feedPageBackdrop(document, theme, media, pageTones.get(theme));
    const plain = buildRenderContext(document, theme, media);
    const ctx = {
        ...(backdrop ? onPageBackdrop(plain, feedBackdropSurface(backdrop)) : plain),
        labels: INVITATION_LABELS.en,
        ownBackgrounds: true,
    };
    const view: FeedTopView = {
        look: true,
        lang: 'en',
        fontFaces: '',
        ctx,

        pageCtx: ctx,
        themeId: document.themeId,
        sections: document.sections,
        frame: feedFrame(document, { ended: false }),
        drawsMiddle: true,
        rsvpMoves: false,
        pageBackground: null,
        opening: null,
        backdrop,
        defaultLook: null,
    };
    return (
        <>
            <FeedLookTop
                view={view}
                mode={mode}
                cover={<Box label="Cover + title" />}
                coverRow={<FeedInvitationTopRow modeSwitch={<FeedModeSwitch mode="invitation" onSelect={noop} className="md:hidden" />} />}
                stories={<Box label="Stories" />}
                rsvp={<Box label="RSVP" />}
                endLine={mode === 'invitation' && <InvitationFooter />}
                dateRow={bar && <EventInfo date={Date.UTC(2026, 8, 12)} place="Santorini" className="w-full px-4" />}
                bar={bar && <FeedTopBar event={barEvent} isHost countdown={<Countdown eventId={barEvent.id} time={Date.UTC(2026, 8, 12, 15)} />} />}
            />
            {/* Posts, in a plain block as FeedPostList draws them */}
            <div>
                {children ?? (
                    <>
                        <PostCard post={storyPost({ media: [storyPhotos[0]] })} />
                        <PostCard post={storyPost({ id: 'post-text', type: 'TEXT', media: [], content: 'What a day!' })} endsPage />
                    </>
                )}
            </div>
        </>
    );
}

// The page's backdrop as EventThemeScope draws it.
function BackdropScope({ page, className, children }: { page: FeedPageTheme; className: string; children: ReactNode }) {
    const { backdrop = null, cardColor, tone } = page;
    const style = {
        ...eventThemeStyle(page.theme?.backgroundColor, { cardColor, toned: Boolean(tone) }),
        ...feedBackdropStyle(backdrop),
        ...pageToneStyle(tone),
    } as CSSProperties;
    return (
        <div data-event-scope="" {...pageToneProps(tone)} className={cn(feedBackdropClassName(backdrop), className)} style={style}>
            {/* Fixed picture */}
            {backdrop?.fixed && <FeedBackdropLayer />}
            {/* Page */}
            <div className="feed-backdrop-content">{children}</div>
        </div>
    );
}

// Publishes the switch the side panel draws, as the feed page does.
function SidebarSwitch({ mode }: { mode: FeedMode }) {
    const bar = useMemo(
        (): FeedBar => ({
            eventId: 'evt-story',
            eventType: 'WEDDING',
            main: null,
            middle: null,
            sections: [],
            showsPlaylist: false,
            onSelectSection: noop,
            desktopSpan: null,
            modeSwitch: { mode, onSelect: noop },
        }),
        [mode],
    );
    usePublishFeedBar(bar);
    return null;
}

// `whole` draws the page as the app does: the sticky header and, on desktop, the side panel, in a
// scrolling page, so the header strip and the panel can be checked against the page behind them.
function ThemedPage({ whole = false, ...props }: PageProps) {
    const page = pageOf(props);
    const invitation = props.mode === 'invitation';
    if (!whole) {
        return (
            <BackdropScope page={page} className="mx-auto min-h-screen max-w-2xl bg-event">
                <FeedColumn {...props} />
            </BackdropScope>
        );
    }
    return (
        <div data-testid="page" className="no-scrollbar h-screen overflow-y-auto">
            <BackdropScope page={page} className="bg-event">
                <div className="flex">
                    {/* Feed */}
                    <div className="min-w-0 flex-1">
                        <div className={cn('mx-auto flex w-full flex-col lg:max-w-2xl', invitation && 'pb-8')}>
                            {!invitation && <Header modeSwitch={<FeedModeSwitch mode="feed" onSelect={noop} className="md:hidden" />} />}
                            <FeedColumn {...props} />
                        </div>
                    </div>
                    {/* Right panel, with the switch at its top */}
                    <SidebarSwitch mode={invitation ? 'invitation' : 'feed'} />
                    <RightContextPanel />
                </div>
            </BackdropScope>
        </div>
    );
}

const noop = () => undefined;

// Scrolls the page to `top` (the end when it's past it) and waits for the header strip's line.
const scrollPageTo =
    (top: number) =>
    async ({ canvasElement }: { canvasElement: HTMLElement }) => {
        const page = await within(canvasElement).findByTestId('page');
        page.scrollTop = Math.min(top, page.scrollHeight - page.clientHeight);
        page.dispatchEvent(new Event('scroll'));
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    };

// Part way, so the header strip sits over the page's middle.
const scrollPage = scrollPageTo(420);

// Posts with a playlist digest between them.
const DIGEST_POSTS = [
    storyPost({ id: 'digest-feed-photo', media: [storyPhotos[0]] }),
    storyPost({ id: 'digest-feed-text', type: 'TEXT', media: [], content: 'What a day!' }),
    storyPost({ id: 'digest-feed-digest', type: 'PLAYLIST', author: null, media: [], content: '🎵 5 new songs were added to the playlist!' }),
    storyPost({ id: 'digest-feed-lone', type: 'TEXT', media: [], content: 'What a day!' }),
];

const meta = {
    title: 'Feed/Layout/FeedThemedPage',
    component: ThemedPage,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen' },
    args: { theme: LIGHT },
} satisfies Meta<typeof ThemedPage>;

export default meta;
type Story = StoryObj<typeof meta>;

// A theme with a content picture: it runs down the whole page, and the dress code section on "auto" shows the page
// through (KAN-329).
export const ThemeWithPicture: Story = {};

// Right after picking a theme with different top and content images: FAQ and RSVP sit on the page's picture.
export const AfterThemePick: Story = { args: { theme: TWO_IMAGES, document: PICKED_LAYOUT } };

// The same at mobile width.
export const AfterThemePickMobile: Story = { ...AfterThemePick, globals: { viewport: { value: 'mobile' } } };

// The whole page, scrolled: the header strip shows the page's picture lined up with it, and the side panel sits on it.
export const WholePageScrolled: Story = { args: { theme: LIGHT, document: PICKED_LAYOUT, whole: true }, play: scrollPage };

// The same at mobile width (no side panel).
export const WholePageScrolledMobile: Story = { ...WholePageScrolled, globals: { viewport: { value: 'mobile' } } };

// Posts with a playlist digest between them, on the page's picture.
export const PostsWithDigest: Story = {
    args: {
        theme: LIGHT,
        children: <FeedPostList items={withPartnerCards(DIGEST_POSTS, null)} partnerBranding={null} eventId="evt-story" endsWithPost />,
    },
};

// The host's side panel on every kind of theme: a white curtain over the page's picture or colour.
const hostPanel: Pick<Story, 'parameters' | 'beforeEach' | 'globals'> = {
    parameters: { app: { member: storyHostMember } },
    globals: { viewport: { value: 'desktop' } },
    beforeEach({ msw }) {
        msw.use(...hostPanelHandlers());
    },
};

export const HostPanelLight: Story = { ...hostPanel, tags: ['visual-desktop-only'], args: { theme: LIGHT, whole: true } };
export const HostPanelDark: Story = { ...hostPanel, tags: ['visual-desktop-only'], args: { theme: DARK, whole: true } };
export const HostPanelSolid: Story = { ...hostPanel, tags: ['visual-desktop-only'], args: { theme: SOLID, whole: true } };

// A dark solid colour stays dark: light text on it, posts on its light tone. A middle colour gets dark text.
export const DarkColor: Story = { args: { document: inColor('#1B2A4A'), whole: true } };
export const DarkColorMobile: Story = { ...DarkColor, globals: { viewport: { value: 'mobile' } } };
export const DarkColorSections: Story = { args: { document: inColor('#1B2A4A', FILLED_LAYOUT), children: <></> } };
export const MiddleColor: Story = { args: { document: inColor('#FF7A59'), whole: true } };
export const DarkThemeMobile: Story = { args: { theme: DARK, whole: true }, globals: { viewport: { value: 'mobile' } } };
export const HostPanelDarkColor: Story = { ...hostPanel, tags: ['visual-desktop-only'], args: { document: inColor('#1B2A4A'), whole: true } };

// The bar above the stories, straight on the page: dark text on a light theme, light text on a dark one.
const withTopBar: Pick<Story, 'parameters' | 'globals'> = {
    parameters: { app: { event: barEvent, member: storyHostMember } },
    globals: { viewport: { value: 'mobile' } },
};
export const TopBarOnTheme: Story = { ...withTopBar, args: { theme: LIGHT, whole: true, mode: 'feed', bar: true } };
export const TopBarOnDarkTheme: Story = { ...withTopBar, args: { theme: DARK, whole: true, mode: 'feed', bar: true } };

// Invitation mode: no header, and the small footer at the end, on a light theme, a dark one and a dark colour.
const toTheEnd = scrollPageTo(Number.MAX_SAFE_INTEGER);
export const InvitationEnd: Story = { args: { theme: LIGHT, whole: true, mode: 'invitation', children: <></> }, play: toTheEnd };
export const InvitationEndDarkTheme: Story = { args: { theme: DARK, whole: true, mode: 'invitation', children: <></> }, play: toTheEnd };
export const InvitationEndDarkColor: Story = {
    args: { document: inColor('#1B2A4A'), whole: true, mode: 'invitation', children: <></> },
    play: toTheEnd,
};
