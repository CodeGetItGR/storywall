import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';

import { withAppContext } from '@/.storybook/appContext';
import { STORY_EVENT_ID, storyEvent, storyHostMember, storyModules, storyQrLink } from '@/.storybook/fixtures';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import type { EventCapabilitiesDto, QrLinkResponseDto } from '@/lib/api/types';

// A lite event's phone bar: the StoryWall logo · the guest QR code · Home (always the centre) · Share or the Bundle's
// other page · account. Without the logo, ☰ stands beside the account.
// The story draws the real tab bar on the lite home's path.

const LITE: EventCapabilitiesDto = {
    kind: 'LITE',
    home: 'WISHBOOK',
    takesGuests: false,
    hasSchedule: false,
    showsDetailsSettings: false,
    showsShareLinks: false,
    showsGuestCode: true,
    guestCodeActions: [],
};
const wishbookOnly = storyEvent({ title: 'Wishbook test', capabilities: LITE, modules: storyModules(['wishbook', 'qr_cards']) });
const bundle = storyEvent({
    title: 'Anna & Nick',
    capabilities: { ...LITE, home: 'GALLERY' },
    modules: storyModules(['gallery', 'wishbook', 'qr_cards']),
});
const guestCode = (status: QrLinkResponseDto['status']) =>
    storyQrLink({ id: 'qr-guest', token: 'guest-token', publicUrl: 'https://storywall.app/q/guest-token', targetType: 'GUEST', status });

function LiteBarOnTabBar() {
    return (
        <div className="h-screen bg-background">
            <MobileTabBar />
        </div>
    );
}

const meta = {
    title: 'Lite home/Phone bar',
    component: LiteBarOnTabBar,
    decorators: [withAppContext],
    parameters: {
        layout: 'fullscreen',
        app: { event: wishbookOnly, member: storyHostMember },
        nextjs: { navigation: { pathname: `/events/${STORY_EVENT_ID}/tools/wishbook` } },
    },
    beforeEach({ msw }) {
        msw.use(http.get('*/api/events/:eventId/qr-links', () => HttpResponse.json([guestCode('ACTIVE')])));
    },
} satisfies Meta<typeof LiteBarOnTabBar>;

export default meta;
type Story = StoryObj<typeof meta>;

// Wishbook or QR plan: StoryWall logo · QR code · Home · Share link · account.
export const OnePagePlan: Story = { tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };

// The Bundle on its gallery: StoryWall logo · QR code · Home (the gallery) · Wishbook · account.
export const BundleOnGallery: Story = {
    parameters: {
        app: { event: bundle, member: storyHostMember },
        nextjs: { navigation: { pathname: `/events/${STORY_EVENT_ID}/tools/gallery` } },
    },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};

// The Bundle on its wishbook, which is marked.
export const BundleOnWishbook: Story = {
    parameters: { app: { event: bundle, member: storyHostMember } },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};

// The guest code is off: the QR button opens the QR settings, and Share hides.
export const GuestCodeInactive: Story = {
    beforeEach({ msw }) {
        msw.use(http.get('*/api/events/:eventId/qr-links', () => HttpResponse.json([guestCode('EXPIRED')])));
    },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};
