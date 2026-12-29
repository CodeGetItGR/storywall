import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';

import { withAppContext } from '@/.storybook/appContext';
import { storyEvent, storyHostMember, storyMember, storyModules, storyQrLink } from '@/.storybook/fixtures';
import { onDarkPage } from '@/.storybook/pageTone';
import { Countdown } from '@/components/feed/Countdown';
import { EventInfo } from '@/components/feed/EventInfo';
import { FeedTopBar } from '@/components/feed/topBar/FeedTopBar';
import type { VendorMeDto, VendorRowDto } from '@/lib/api/types';
import { useActiveEvent, useIsHost } from '@/providers/EventProvider';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

// A live event whose plan has every quick action: its upload code takes photos.
const fullEvent = storyEvent({
    uploadToken: 'up-story',
    modules: storyModules(['posts', 'rsvp', 'playlist', 'stories', 'gallery', 'wishlist', 'wishbook', 'schedule', 'vendors']),
});

const vendorRows = [
    { id: 'v1', memberId: 'mem-v1', vendorType: 'PHOTOGRAPHER', businessName: 'Studio Light', link: null, hiddenByHost: false, optedOut: false },
] as unknown as VendorRowDto[];

const planner = {
    vendorId: 'v2',
    vendorType: 'PLANNER',
    capabilities: ['ANNOUNCE', 'QR_READ', 'RSVP_REPORT', 'SCHEDULE_EDIT'],
    accessEndsAt: '2026-08-04T15:00:00Z',
    accessOpen: true,
    profileComplete: true,
    showPartnerPrompt: false,
    proStorageBytes: null,
    proUsedBytes: null,
    optedOut: false,
    hiddenByHost: false,
} as unknown as VendorMeDto;

type StoryArgs = {
    // An ISO date the countdown runs to; null when the header has the countdown.
    countsTo: string | null;
};

// The bar, and the date and place row whose edges it lines up with. On the page the stories sit between them.
function AboveDateRow({ countsTo }: StoryArgs) {
    const event = useActiveEvent();
    const isHost = useIsHost();
    if (!event) return null;

    return (
        <div className="mx-auto w-full max-w-2xl pt-4 pb-8">
            <FeedTopBar
                event={event}
                isHost={isHost}
                countdown={countsTo && <Countdown eventId={event.id} time={new Date(countsTo).getTime()} />}
            />
            <EventInfo date={Date.UTC(2026, 6, 4)} place="Santorini" className="mt-3 w-full px-4" />
        </div>
    );
}

const meta = {
    title: 'Feed/FeedTopBar',
    component: AboveDateRow,
    args: { countsTo: '2026-09-12T15:00:00Z' },
    globals: { viewport: { value: 'mobile' } },
    parameters: { layout: 'fullscreen', app: { event: fullEvent, member: storyHostMember } },
    decorators: [
        (Story) => (
            <FeedEditorFlagProvider enabled>
                <Story />
            </FeedEditorFlagProvider>
        ),
        withAppContext,
    ],
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/events/:eventId/vendors', () => HttpResponse.json(vendorRows)),
            http.get('*/api/events/:eventId/vendors/me', () => HttpResponse.json({ status: 404 }, { status: 404 })),
            http.get('*/api/events/:eventId/qr-links', () => HttpResponse.json([storyQrLink()])),
        );
    },
} satisfies Meta<typeof AboveDateRow>;

export default meta;
type Story = StoryObj<typeof meta>;

const asGuest = { app: { event: fullEvent, member: storyMember() } };

// The host's four: photos, wishbook, share and vendors.
export const Host: Story = {};

// More than 99 days away: the widest countdown.
export const HostFarAway: Story = { args: { countsTo: '2027-06-12T11:59:59Z' } };

// The event has started.
export const HostStarted: Story = { args: { countsTo: '2020-06-12T15:00:00Z' } };

// A guest has no Share.
export const Guest: Story = { parameters: asGuest };

// A vendor's own tools come first; the row scrolls sideways beside the countdown.
export const Vendor: Story = {
    parameters: asGuest,
    beforeEach({ msw }) {
        msw.use(http.get('*/api/events/:eventId/vendors/me', () => HttpResponse.json(planner)));
    },
};

// Without an invitation the header has the countdown, and the actions spread over the bar.
export const NoInvitation: Story = { args: { countsTo: null } };
export const NoInvitationVendor: Story = { ...Vendor, args: { countsTo: null } };

// No quick actions: the countdown alone, in the middle.
export const CountdownOnly: Story = {
    parameters: { app: { event: storyEvent({ uploadToken: null, modules: storyModules(['posts']) }), member: storyMember() } },
    beforeEach({ msw }) {
        msw.use(http.get('*/api/events/:eventId/vendors', () => HttpResponse.json([])));
    },
};

// A dark page.
export const OnDarkPage: Story = { decorators: [onDarkPage] };
