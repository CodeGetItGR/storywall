import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';

import { withAppContext } from '@/.storybook/appContext';
import { storyHostMember, storyQrLink } from '@/.storybook/fixtures';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { businessSectionKeys, publishBusinessSections } from '@/lib/businessSections';

const meta = {
    title: 'Layout/MobileTabBar',
    component: MobileTabBar,
    globals: { viewport: { value: 'mobile' } },
    tags: ['visual-mobile-only'],
    parameters: {
        layout: 'fullscreen',
    },
    decorators: [
        withAppContext,
        (Story) => (
            <div className="h-screen">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof MobileTabBar>;

export default meta;
type Story = StoryObj<typeof meta>;

// KAN-320: the app's one phone bar. On the feed the page publishes it (FeedPhaseBar stories); here, the pages that
// draw it themselves.

// An event page off the feed: the feed's bar, worked out by the tab bar itself.
export const OffTheFeed: Story = {
    parameters: { nextjs: { navigation: { pathname: '/events/evt-story/tools/schedule' } } },
};

// A host page: the same bar, with the host's next step.
export const HostPage: Story = {
    parameters: { app: { member: storyHostMember }, nextjs: { navigation: { pathname: '/events/evt-story/manage' } } },
    beforeEach({ msw }) {
        msw.use(http.get('*/api/events/:eventId/qr-links', () => HttpResponse.json([storyQrLink()])));
    },
};

// The business page: Your events · Your services · a big round Home back to the event · Contact · the account.
export const BusinessPage: Story = {
    parameters: { nextjs: { navigation: { pathname: '/business' } } },
    // The page publishes its sections; there is no page behind the bar here.
    beforeEach() {
        publishBusinessSections(businessSectionKeys(true));
        return () => publishBusinessSections([]);
    },
};

// Nothing shows while the event loads.
export const EventLoading: Story = {
    parameters: { app: { eventLoading: true } },
};
