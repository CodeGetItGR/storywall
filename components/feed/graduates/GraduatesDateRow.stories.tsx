import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { useLocale } from 'next-intl';
import type { ReactNode } from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { storyEvent } from '@/.storybook/fixtures';
import { STORY_THEME, storyGraduates, storyInvitationMedia } from '@/.storybook/invitation';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { GraduatesDateRow } from '@/components/feed/graduates/GraduatesDateRow';
import { GraduatesTop } from '@/components/feed/graduates/GraduatesTop';
import { FeedLook, FeedNative } from '@/components/feed/layout/FeedLook';
import type { EventGiftAccountResponseDto } from '@/lib/api/types';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { buildRenderContext } from '@/lib/invitation/render';
import type { Graduate } from '@/lib/invitation/sections';

const ctx = buildRenderContext(defaultFeedLayout(), STORY_THEME, storyInvitationMedia);
const event = storyEvent({ eventType: 'GRADUATION', title: 'Δοκιμή αποφοίτησης' });

const giftAccount: EventGiftAccountResponseDto = {
    id: 'gift-1',
    eventId: event.id,
    iban: 'GR1601101250000000012300695',
    accountHolder: 'Μαρία Παπαδοπούλου',
    bankName: 'Alpha Bank',
    note: null,
    updatedAt: '2026-05-01T09:00:00Z',
};
const withGiftAccount = http.get('*/api/events/:eventId/gift-account', () => HttpResponse.json(giftAccount));

// The feed's invitation look around the top, as on the page.
function Look({ children }: { children: ReactNode }) {
    const locale = useLocale();
    return (
        <FeedLook ctx={ctx} lang={locale} fontFaces="">
            <FeedNative>
                <div className="mx-auto max-w-2xl py-3">{children}</div>
            </FeedNative>
        </FeedLook>
    );
}

// A Graduation event's top with the date and place row under it (KAN-306).
// place: a place name other than the event's; noDate: an event without a date; nextBlock: a positioned white block right under the row, as the page's next section.
function TopWithRow({ graduates, place, noDate, nextBlock }: { graduates: readonly Graduate[]; place?: string; noDate?: boolean; nextBlock?: boolean }) {
    const placed = place ? { ...event, location: { ...event.location!, name: place } } : event;
    const shown = noDate ? { ...placed, schedule: { ...placed.schedule, startAt: null } } : placed;
    return (
        <Look>
            <GraduatesTop graduates={graduates} title={event.title} media={ctx} />
            <GraduatesDateRow event={shown} placeHref="/events/evt-story/location/main" wishlist graduates={graduates} media={ctx} editing={false} className="w-full px-4" />
            {nextBlock && <section className="relative h-24 bg-white" />}
        </Look>
    );
}

const meta = {
    title: 'Feed/Graduates/GraduatesDateRow',
    component: TopWithRow,
    args: { graduates: storyGraduates(3) },
    parameters: { layout: 'fullscreen', app: { event } },
    decorators: [withAppContext],
    // parameters.gift: the event has a gift list.
    beforeEach({ msw, parameters }) {
        if (parameters.gift) msw.use(withGiftAccount);
    },
} satisfies Meta<typeof TopWithRow>;

export default meta;
type Story = StoryObj<typeof meta>;

// The Graduates button alone, in the middle of the row.
export const GraduatesButton: Story = {};

// With a gift list too: both buttons on a line under the row.
export const WithGift: Story = {
    parameters: { gift: true },
};

// One graduate: no Graduates button, the gift button in the middle.
export const OneGraduateWithGift: Story = {
    args: { graduates: storyGraduates(1) },
    parameters: { gift: true },
};

// One graduate and no gift list: the row as on any feed.
export const OneGraduate: Story = { args: { graduates: storyGraduates(1) } };

// The Graduates button opens the sheet with each graduate's degree and university.
export const SheetOpen: Story = {
    tags: ['visual-mobile-only'],
    play: async ({ canvasElement }) => {
        await userEvent.click(await within(canvasElement).findByRole('button', { name: /^(Απόφοιτοι|Graduates)$/ }));
        const sheet = await waitForOpen('dialog');
        await expect(within(sheet).getByText('Πτυχίο Πληροφορικής · ΑΠΘ')).toBeInTheDocument();
    },
};

// Without a date the button stays in the middle and the place on its side.
export const NoDate: Story = {
    args: { noDate: true },
    play: async ({ canvasElement }) => {
        const button = await within(canvasElement).findByRole('button', { name: /^(Απόφοιτοι|Graduates)$/ });
        const row = canvasElement.querySelector<HTMLElement>('[data-row-middle]')!.parentElement!.getBoundingClientRect();
        const box = button.getBoundingClientRect();
        await expect(Math.abs(box.left + box.width / 2 - (row.left + row.width / 2))).toBeLessThan(2);
    },
};

// A long place name shortens; the Graduates button keeps its size, centred in the row, its shadow over the next block.
export const LongPlace: Story = {
    args: { place: 'Αμφιθέατρο Εθνικού και Καποδιστριακού Πανεπιστημίου Αθηνών', nextBlock: true },
    play: async ({ canvasElement }) => {
        const button = await within(canvasElement).findByRole('button', { name: /^(Απόφοιτοι|Graduates)$/ });
        const row = canvasElement.querySelector<HTMLElement>('[data-row-middle]')!.parentElement!.getBoundingClientRect();
        const box = button.getBoundingClientRect();
        await expect(box.width).toBeGreaterThanOrEqual(44);
        await expect(Math.abs(box.left + box.width / 2 - (row.left + row.width / 2))).toBeLessThan(2);
    },
};
