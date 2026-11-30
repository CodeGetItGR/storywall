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
function TopWithRow({ graduates }: { graduates: readonly Graduate[] }) {
    return (
        <Look>
            <GraduatesTop graduates={graduates} title={event.title} media={ctx} />
            <GraduatesDateRow event={event} placeHref="/events/evt-story/location/main" wishlist graduates={graduates} media={ctx} editing={false} className="mt-3 w-full px-4" />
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
