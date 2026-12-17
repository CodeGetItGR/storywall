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
import type { FeedBarMain } from '@/lib/feedBar';
import type { FeedNextStep } from '@/lib/feedPhase';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';

// KAN-320: on a phone the feed's bar takes the tab bar's place: Home · ☰ · + · the next step (an icon) · the account.
// The story publishes the bar as the feed page does and draws the real tab bar.

const sample = (type: SectionType) => ({ ...(SAMPLE_SECTIONS[type] as InvitationSection), id: `s-${type}` }) as InvitationSection;
const SECTIONS = [sample('coupleNames'), sample('invitation'), sample('program'), sample('locations'), sample('dressCode'), sample('gift'), sample('faq')];

// overPosts: cards fill the page behind the bar, as on the feed.
function FeedBarOnTabBar({ step, overPosts = false }: { step: FeedNextStep | null; overPosts?: boolean }) {
    const bar = useMemo(() => {
        const main: FeedBarMain | null = step && { step, href: step === 'rsvp' || step === 'wish' ? '/events/evt-story/tools/rsvp' : null, run: fn() };
        return { eventId: STORY_EVENT_ID, eventType: 'WEDDING' as const, main, middle: { kind: 'compose' as const }, sections: SECTIONS, onSelectSection: fn() };
    }, [step]);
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
export const OverPosts: Story = { args: { step: 'photo', overPosts: true }, tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };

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
