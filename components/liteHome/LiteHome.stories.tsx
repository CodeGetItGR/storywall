import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';

import { withAppContext } from '@/.storybook/appContext';
import { STORY_EVENT_ID, storyEvent, storyHostMember, storyMember, storyModules, storyQrLink } from '@/.storybook/fixtures';
import { stagingBackground } from '@/.storybook/stagingThemes';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { LiteHomeHeader } from '@/components/liteHome/LiteHomeHeader';
import { useLiteHome } from '@/hooks/useLiteHome';
import type { EventCapabilitiesDto } from '@/lib/api/types';
import type { LiteModulePage } from '@/lib/eventCapabilities';

// A lite event's home as its host sees it: the banner (Add cover photo until there is one, then a pencil), the
// actions the bar has no slot for, the phone bar with the StoryWall logo, and the green Overview button.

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
// A painted theme background stands in for the host's cover photo.
const withCover = { ...wishbookOnly, coverMedia: { ...({} as NonNullable<typeof wishbookOnly.coverMedia>), mediaUrl: stagingBackground('wedding-001-top').mobile } };
const bundle = storyEvent({
    title: 'Anna & Nick',
    capabilities: { ...LITE, home: 'GALLERY' },
    modules: storyModules(['gallery', 'wishbook', 'qr_cards']),
});
const guestCode = storyQrLink({ id: 'qr-guest', token: 'guest-token', publicUrl: 'https://storywall.app/q/guest-token', targetType: 'GUEST', status: 'ACTIVE' });

function noDownload() {}

function LiteHomeScreen({ page }: { page: LiteModulePage }) {
    const home = useLiteHome(page, { onDownload: noDownload });
    return (
        <div className="min-h-screen bg-background">
            <main className="mx-auto max-w-5xl px-3 pb-32">{home.isHome && <LiteHomeHeader home={home} />}</main>
            <MobileTabBar />
        </div>
    );
}

const meta = {
    title: 'Lite home/Home',
    component: LiteHomeScreen,
    decorators: [withAppContext],
    args: { page: 'wishbook' },
    parameters: {
        layout: 'fullscreen',
        app: { event: wishbookOnly, member: storyHostMember },
        nextjs: { navigation: { pathname: `/events/${STORY_EVENT_ID}/tools/wishbook` } },
    },
    beforeEach({ msw }) {
        msw.use(http.get('*/api/events/:eventId/qr-links', () => HttpResponse.json([guestCode])));
    },
} satisfies Meta<typeof LiteHomeScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

// No cover yet: the placeholder asks for one. Download all sits under the banner; the bar is
// StoryWall logo · QR code · Home (always the centre) · Share link · account.
export const NoCover: Story = { tags: ['visual-mobile-only'], globals: { viewport: { value: 'mobile' } } };

// With a cover: a pencil on the banner opens Settings at the cover photo.
export const WithCover: Story = {
    parameters: { app: { event: withCover, member: storyHostMember } },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};

// The Bundle on its gallery: Download all and Share link under the banner, the wishbook beside Home, which is the gallery.
export const Bundle: Story = {
    args: { page: 'gallery' },
    parameters: {
        app: { event: bundle, member: storyHostMember },
        nextjs: { navigation: { pathname: `/events/${STORY_EVENT_ID}/tools/gallery` } },
    },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
};

// A co-host can't buy the upgrade: ☰ stands beside the account, and the wishbook moves to the far left.
export const BundleCoHost: Story = {
    ...Bundle,
    parameters: {
        ...Bundle.parameters,
        app: { event: bundle, member: storyMember({ id: 'mem-cohost', role: 'HOST', displayName: 'Nikos Alexiou', userId: 'usr-cohost' }) },
    },
    tags: ['visual-mobile-only'],
};

// Desktop: every action as a tile, the upgrade among them; no phone bar.
export const Desktop: Story = { parameters: { app: { event: withCover, member: storyHostMember } }, tags: ['visual-desktop-only'] };
