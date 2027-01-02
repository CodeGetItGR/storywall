import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useMemo } from 'react';
import { fn, userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { STORY_EVENT_ID, storyMember } from '@/.storybook/fixtures';
import { hostPanelHandlers } from '@/.storybook/handlers';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { usePublishFeedBar } from '@/hooks/useFeedBar';
import type { FeedBarMain, FeedBarMiddle } from '@/lib/feedBar';
import type { FeedNextStep } from '@/lib/feedPhase';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';

// KAN-320 / KAN-344: on a phone the feed's bar takes the tab bar's place: Home · the next step (an icon) · the middle
// button · ☰ · the account. The story publishes the bar as the feed page does and draws the real tab bar.

const sample = (type: SectionType) => ({ ...(SAMPLE_SECTIONS[type] as InvitationSection), id: `s-${type}` }) as InvitationSection;
const SECTIONS = [
    sample('coupleNames'),
    sample('invitation'),
    sample('program'),
    sample('locations'),
    sample('dressCode'),
    sample('gift'),
    sample('faq'),
];

type MiddleKind = 'compose' | 'edit' | 'socialFeed' | null;

// The middle button each kind stands for (lib/feedBar): the +, the host's Edit pencil, the way to Social Feed, or none.
function middleOf(kind: MiddleKind): FeedBarMiddle {
    if (kind === null) return null;
    return kind === 'compose' ? { kind } : { kind, run: fn() };
}

type FeedBarOnTabBarProps = {
    step: FeedNextStep | null;
    middle?: MiddleKind;
    overPosts?: boolean;
    sections?: readonly InvitationSection[];
    desktop?: boolean;
};

// Where the feed's column is on a 1280 px screen, between the menu and the right panel.
const DESKTOP_COLUMN = { left: 142, width: 776 };

// overPosts: cards fill the page behind the bar, as on the feed. desktop: the bar on a computer.
function FeedBarOnTabBar({ step, middle = 'compose', overPosts = false, sections = SECTIONS, desktop = false }: FeedBarOnTabBarProps) {
    const bar = useMemo(() => {
        const main: FeedBarMain | null = step && {
            step,
            href: step === 'rsvp' || step === 'wish' ? '/events/evt-story/tools/rsvp' : null,
            run: fn(),
        };
        // As the page does: no Playlist row on the Invitation.
        const showsPlaylist = middle === 'compose';
        const desktopSpan = desktop ? DESKTOP_COLUMN : null;
        return {
            eventId: STORY_EVENT_ID,
            eventType: 'WEDDING' as const,
            main,
            middle: middleOf(middle),
            sections,
            showsPlaylist,
            onSelectSection: fn(),
            desktopSpan,
            modeSwitch: null,
        };
    }, [step, middle, sections, desktop]);
    usePublishFeedBar(bar);
    return (
        <div className="h-screen bg-background">
            {/* Posts */}
            {overPosts && (
                <div className="flex flex-col gap-3 bg-event p-3">
                    {[1, 2, 3, 4, 5, 6].map((card) => (
                        <div key={card} className="h-40 rounded-xl border border-event-card-line bg-event-card" />
                    ))}
                </div>
            )}
            <MobileTabBar />
        </div>
    );
}

const meta = {
    title: 'Feed/Phase bar',
    component: FeedBarOnTabBar,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', nextjs: { navigation: { pathname: '/events/evt-story/feed' } } },
    args: { step: 'rsvp' },
} satisfies Meta<typeof FeedBarOnTabBar>;

export default meta;
type Story = StoryObj<typeof meta>;

// Before the day: the guest hasn't replied.
export const Rsvp: Story = { tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };

// Before the day, once replied.
export const SaveDate: Story = { args: { step: 'calendar' }, tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };

// On the day, for guests and hosts.
export const AddPhoto: Story = { args: { step: 'photo' }, tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };

// After the day, until the guest has left a wish.
export const AddWish: Story = { args: { step: 'wish' }, tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };

// The + stands on the same bottom line as the other buttons and pokes out above the bar, ringed in white (B1).
export const OverPosts: Story = {
    args: { step: 'photo', overPosts: true },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};

// Hosts and co-hosts before the day: their invitation link.
export const HostShare: Story = {
    args: { step: 'share' },
    parameters: { app: { member: storyMember({ role: 'HOST' }) } },
    beforeEach({ msw }) {
        msw.use(...hostPanelHandlers());
    },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};

// KAN-344, the Invitation view. A host who can edit: the Edit pencil in the middle.
export const InvitationHost: Story = {
    args: { step: 'share', middle: 'edit' },
    parameters: { app: { member: storyMember({ role: 'HOST' }) } },
    beforeEach({ msw }) {
        msw.use(...hostPanelHandlers());
    },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};

// The same bar on a computer, over the feed's column (owner, 2026-12-29).
export const InvitationHostDesktop: Story = {
    args: { step: 'share', middle: 'edit', desktop: true },
    parameters: { app: { member: storyMember({ role: 'HOST' }) } },
    beforeEach({ msw }) {
        msw.use(...hostPanelHandlers());
    },
    tags: ['visual-desktop-only'],
};

// A guest on the Invitation view: the Social Feed button in the middle.
export const InvitationGuest: Story = { args: { middle: 'socialFeed' }, tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };

// A guest of an invitation-only event: no middle button, so Home · RSVP · ☰ · account.
export const InvitationOnlyGuest: Story = { args: { middle: null }, tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };

// No step left and no middle button: Home · ☰ · account, spread evenly.
export const NoStepNoMiddle: Story = { args: { step: null, middle: null }, tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };

// No step left, with the +: Home · an empty spot · + · ☰ · account, so the + holds the bar's centre (owner, 2026-12-18).
export const NoStepCompose: Story = {
    args: { step: null, middle: 'compose' },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};

// No step left, with the host's Edit pencil: Home · an empty spot · pencil · ☰ · account, the pencil at the centre.
export const NoStepEdit: Story = {
    args: { step: null, middle: 'edit' },
    parameters: { app: { member: storyMember({ role: 'HOST' }) } },
    beforeEach({ msw }) {
        msw.use(...hostPanelHandlers());
    },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};

// ☰: the sections in the host's order, then the tab bar's other items.
export const SectionsSheet: Story = {
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
    async play({ canvasElement, globals }) {
        const bar = within(canvasElement).getByTestId('feed-phase-bar');
        await userEvent.click(within(bar).getByRole('button', { name: copyFor(globals).MobileTabBar.menu }));
        await waitForOpen('dialog');
    },
};

const LONG_LIST = [
    ...SECTIONS,
    ...(['countdown', 'coupleProfiles', 'weddingSponsors', 'ourStoryProposal', 'accommodation', 'gallery', 'contact'] as const).map((type) =>
        sample(type),
    ),
];

// A guest on the Invitation with every section on: the rows scroll under the title, down to the last one.
export const SectionsSheetLong: Story = {
    args: { middle: 'socialFeed', sections: LONG_LIST },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
    async play({ canvasElement, globals }) {
        const bar = within(canvasElement).getByTestId('feed-phase-bar');
        await userEvent.click(within(bar).getByRole('button', { name: copyFor(globals).MobileTabBar.menu }));
        const sheet = await waitForOpen('dialog');
        within(sheet).getAllByRole('listitem').at(-1)?.scrollIntoView({ block: 'end' });
    },
};
