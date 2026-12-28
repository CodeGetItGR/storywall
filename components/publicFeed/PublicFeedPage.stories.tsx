import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { circusEvent, circusHandlers, circusLayout } from '@/components/designs/feed/designedFeedData';
import { PublicFeedPage } from '@/components/publicFeed/PublicFeedPage';
import type { PublicFeedDto, QrLinkResolutionDto } from '@/lib/api/types';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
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
export const Invitation: Story = {};

// A baptism with a design made of files. The wishes and the photos are for members only.
const circus = circusEvent();
const designed = circusLayout();
const { sections: designedSections, ...designedDocument } = designed.document as InvitationDocument;
const forMembers = ({ id, type }: InvitationSection) => type === 'gallery' || id === 'wishbook';
export const Designed: Story = {
    parameters: { layout: 'fullscreen', msw: { handlers: circusHandlers() } },
    args: {
        feed: feedOf({
            layout: {
                ...designed,
                document: {
                    ...designedDocument,
                    sections: designedSections.map((section) => (forMembers(section) ? stub(section.id, section.type) : section)),
                },
            },
            event: {
                eventType: 'BAPTISM',
                title: circus.title,
                timezone: 'Europe/Athens',
                startAt: circus.schedule.startAt,
                rsvp: { deadline: circus.schedule.rsvpDeadline },
                cover: null,
                location: circus.location,
                sessions: circus.sessions,
                joinUrl: null,
            },
            description: null,
            imageUrls: designed.imageUrls,
            modules: ['save_my_date', 'schedule', 'wishlist'],
        }),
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

// Without Save my date, the RSVP form opens from Yes.
export const RsvpForm: Story = {
    ...OnePage,
    play: async ({ canvasElement }) => {
        const [yes] = await within(canvasElement).findAllByRole('button', { name: /yes|ναι/i });
        await userEvent.click(yes);
        await waitForOpen('dialog');
    },
};
