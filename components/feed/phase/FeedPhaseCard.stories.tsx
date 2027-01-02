import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';

import { withAppContext } from '@/.storybook/appContext';
import { storyEvent, storyMedia, storyPage, storySession } from '@/.storybook/fixtures';
import type { EventDetailResponseDto } from '@/lib/api/types';

import { FeedPhaseCard } from './FeedPhaseCard';

// KAN-320: the one card above the first post in each phase. The story clock is 2026-06-15 15:00 in Athens: each
// event moves the wedding's date around it.

const W = '/landing/qr-wedding';
const PLACES = { locationName: 'Agios Nikolaos church', mapsUrl: 'https://maps.example.com/church' };

function wedding(startAt: string, endAt: string, sessions: ReturnType<typeof storySession>[]): EventDetailResponseDto {
    const event = storyEvent({ sessions });
    return { ...event, schedule: { ...event.schedule, startAt, endAt } };
}

const BEFORE = wedding('2026-07-04T15:00:00Z', '2026-07-05T00:00:00Z', [
    storySession({ ...PLACES, startAt: '2026-07-04T15:00:00Z' }),
    storySession({ id: 's-dinner', title: 'Dinner & party', startAt: '2026-07-04T17:30:00Z', locationName: 'Ktima Orizontes', isMain: false, displayOrder: 1 }),
]);
// Today, around 15:00 in Athens: the ceremony is over, lunch is on, the party is next.
const ON_THE_DAY = wedding('2026-06-15T08:00:00Z', '2026-06-15T23:00:00Z', [
    storySession({ ...PLACES, startAt: '2026-06-15T08:00:00Z', endAt: '2026-06-15T09:30:00Z' }),
    storySession({ id: 's-lunch', title: 'Lunch by the sea', startAt: '2026-06-15T11:00:00Z', endAt: '2026-06-15T13:30:00Z', locationName: 'Ktima Orizontes', displayOrder: 1, isMain: false }),
    storySession({ id: 's-party', title: 'Party', startAt: '2026-06-15T17:00:00Z', locationName: 'Ktima Orizontes', displayOrder: 2, isMain: false }),
]);
const AFTER = wedding('2026-06-14T14:00:00Z', '2026-06-14T23:00:00Z', [storySession({ ...PLACES, startAt: '2026-06-14T14:00:00Z' })]);

const PHOTOS = [
    storyMedia('p1', { mediaUrl: `${W}/guest-photo-first-dance.webp` }),
    storyMedia('p2', { mediaUrl: `${W}/gallery-party.webp` }),
    storyMedia('p3', { mediaUrl: `${W}/gallery-tender-moment.webp` }),
    storyMedia('p4', { mediaUrl: `${W}/gallery-bride-portrait.webp` }),
];

const meta = {
    title: 'Feed/Phase card',
    component: FeedPhaseCard,
    decorators: [
        (Story) => (
            <div className="mx-auto flex max-w-2xl flex-col bg-background py-4">
                <Story />
            </div>
        ),
        withAppContext,
    ],
    parameters: { app: { event: BEFORE } },
    args: { kind: 'rsvp', event: BEFORE, promptText: 'Show us the first dance!' },
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/events/:eventId/media', () => HttpResponse.json(storyPage(PHOTOS, 49))),
            http.get('*/api/events/:eventId/wishbook/mine', () => HttpResponse.json(storyPage([]))),
        );
    },
} satisfies Meta<typeof FeedPhaseCard>;

export default meta;
type Story = StoryObj<typeof meta>;

// Before the day: the guest hasn't replied.
export const Rsvp: Story = {};

// Before the day, once the guest has replied: the schedule.
export const Schedule: Story = { args: { kind: 'schedule' } };

// On the day: what's on now and next.
export const NowAndNext: Story = { args: { kind: 'nowNext', event: ON_THE_DAY }, parameters: { app: { event: ON_THE_DAY } } };

// On the day without a schedule: the host's photo prompt.
export const PhotoPrompt: Story = {
    args: { kind: 'photoPrompt', event: { ...ON_THE_DAY, sessions: [] } },
    parameters: { app: { event: { ...ON_THE_DAY, sessions: [] } } },
};

// After the day: the gallery.
export const Gallery: Story = { args: { kind: 'gallery', event: AFTER }, parameters: { app: { event: AFTER } } };

// After the day without photos: the wishbook.
export const Wishbook: Story = { args: { kind: 'wishbook', event: AFTER }, parameters: { app: { event: AFTER } } };
