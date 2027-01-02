import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { PublicFeedPage } from '@/components/publicFeed/PublicFeedPage';
import type { PublicFeedDto, QrLinkResolutionDto } from '@/lib/api/types';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import { OPENING_SINCE } from '@/lib/openings/openings';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

const COVER = '/images/post-florals.png';

// A members-only section as the public read sends it: only its id, type and name (guestwall-be FeedLayoutRules.forPublic).
const stub = (id: string, type: string) => ({ id, type, name: type, visible: true, membersOnly: true });

function layoutOf(sections: unknown[]): PublicFeedDto['layout'] {
    const base = defaultFeedLayout();
    const [cover, ...rest] = base.sections;
    return {
        themeSlug: null,
        revision: 1,
        document: { ...base, sections: [cover, ...sections, ...rest] },
        design: null,
        imageUrls: {},
        updatedAt: '2026-06-01T10:00:00Z',
    };
}

const countdown = { ...SAMPLE_SECTIONS.countdown, id: 'countdown' } as InvitationSection;
const faq = { ...SAMPLE_SECTIONS.faq, id: 'faq' } as InvitationSection;
const quiz = feedModuleSection('quiz_polls', () => 'quiz');
const boyOrGirl = feedModuleSection('he_or_she', () => 'vote');
const gifts = feedModuleSection('wishlist', () => 'gifts');

function feedOf(overrides: Partial<PublicFeedDto>): PublicFeedDto {
    return {
        layout: layoutOf([countdown, stub('gallery', 'gallery'), faq, quiz]),
        event: {
            eventType: 'WEDDING',
            title: 'Maria & Nikos',
            timezone: 'Europe/Athens',
            startAt: '2026-07-18T16:00:00Z',
            rsvp: { deadline: '2026-07-01T21:00:00Z' },
            cover: { mediaId: 'cover', width: 1200, height: 800 },
            location: { name: 'Agios Nikolaos, Kifisia', address: null, mapsUrl: null },
            sessions: null,
            joinUrl: null,
        },
        description: 'We would love to celebrate with you.',
        endAt: null,
        wallTheme: null,
        imageUrls: { cover: COVER },
        rsvpOpen: true,
        modules: ['save_my_date', 'quiz_polls'],
        ...overrides,
    };
}

const resolution = { status: 'ACTIVE', targetType: 'EVENT_JOIN', eventId: 'evt-story', eventTitle: 'Maria & Nikos' } as QrLinkResolutionDto;

const meta = {
    title: 'PublicFeed/PublicFeedPage',
    component: PublicFeedPage,
    // The page only exists while the customizable feed is out, as its route sets.
    decorators: [
        (Story) => (
            <FeedEditorFlagProvider enabled>
                <Story />
            </FeedEditorFlagProvider>
        ),
        withAppContext,
    ],
    // A guest with no account, outside any event of theirs.
    parameters: { app: { user: null, event: null } },
    args: { token: 'join-token', resolution, inviteToken: 'invite-token', feed: feedOf({}) },
} satisfies Meta<typeof PublicFeedPage>;

export default meta;
type Story = StoryObj<typeof meta>;

// With Save my date: the invitation, a members-only section locked in its place, the RSVP form and a module block.
export const Invitation: Story = {
    play: async ({ canvasElement }) => {
        // The form loads after the page.
        await within(canvasElement).findByRole('radiogroup');
    },
};

// A new event's first visit: the envelope, closed, over the invitation (KAN-349). Its day is still to come, or no
// opening would play.
export const Opening: Story = {
    args: { feed: feedOf({ createdAt: OPENING_SINCE, event: { ...feedOf({}).event, startAt: '2030-07-18T16:00:00Z' } }) },
    play: async () => {
        await waitForOpen('dialog');
    },
};

// Without Save my date: today's one page. Its Save my date sections and module blocks stay saved but don't draw, as on
// the member feed.
export const OnePage: Story = {
    args: { feed: feedOf({ layout: layoutOf([quiz]), modules: ['quiz_polls'] }) },
};

// RSVP closed and no modules: only the cover, details and the lock at the end.
export const Plain: Story = {
    args: { feed: feedOf({ layout: null, rsvpOpen: false, modules: [] }) },
};

// Sold as an invitation alone: nobody joins, so the couple's gift account shows in place.
export const GiftAccount: Story = {
    args: {
        inviteToken: null,
        feed: feedOf({
            layout: layoutOf([countdown, faq, gifts]),
            modules: ['save_my_date', 'wishlist'],
            giftAccount: { iban: 'GR1601101250000000012300695', accountHolder: 'Μαρία Παπαδοπούλου', bankName: 'Εθνική Τράπεζα', note: null },
        }),
    },
};

// Sold as an invitation alone, before a gender reveal: guests vote in place.
export const BoyOrGirl: Story = {
    args: {
        inviteToken: null,
        feed: feedOf({
            layout: layoutOf([countdown, boyOrGirl]),
            event: { ...feedOf({}).event, eventType: 'GENDER_REVEAL' },
            modules: ['save_my_date', 'he_or_she'],
        }),
    },
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/public/feed/:token/he-or-she', () => HttpResponse.json({ status: 'OPEN', closesAt: null, myGuess: null, tally: null })),
        );
    },
};

// Without Save my date, the RSVP form opens from Yes.
export const RsvpForm: Story = {
    ...OnePage,
    play: async ({ canvasElement }) => {
        const [yes] = await within(canvasElement).findAllByRole('button', { name: /yes|ναι/i });
        await userEvent.click(yes);
        await waitForOpen('dialog');
    },
};
