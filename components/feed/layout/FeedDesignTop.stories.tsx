import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { waitFor, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { storyHostMember, storyMember, storyModules } from '@/.storybook/fixtures';
import { ReadyFeed } from '@/.storybook/readyInvitation';
import { circusEvent, circusHandlers, circusLayout, circusSections, saved, savedModule } from '@/components/designs/feed/designedFeedData';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { InvitationSection } from '@/lib/invitation/sections';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

// An event's invitation with a design made of files on it (KAN-363): the circus, with the event's own data in it.

type PageProps = { event: EventDetailResponseDto; sections?: InvitationSection[]; pack?: unknown };

const event = circusEvent();
const asHost = { app: { event, member: storyHostMember } };

function DesignedPage({ event: shown, sections, pack }: PageProps) {
    return (
        <FeedEditorFlagProvider enabled>
            <ReadyFeed event={shown} layout={circusLayout(sections, pack)} mode="invitation" bare={false} editing={false} coverRow closingLine />
        </FeedEditorFlagProvider>
    );
}

const meta = {
    title: 'Feed/Layout/FeedDesignTop',
    component: DesignedPage,
    args: { event },
    parameters: { layout: 'fullscreen', app: { event, member: storyMember() }, msw: { handlers: circusHandlers() } },
    decorators: [withAppContext],
    // Its backgrounds are CSS pictures, which Storybook doesn't wait for, so they are fetched first.
    loaders: [
        async () => {
            await Promise.all(
                Object.values(keptDesign.urls).map((url) => {
                    const image = new Image();
                    image.src = url;
                    return image.decode();
                }),
            );
        },
    ],
} satisfies Meta<typeof DesignedPage>;

export default meta;
type Story = StoryObj<typeof meta>;

// A guest reads the whole of it. Their wishes and the hosts' gift account come from the server.
export const Guest: Story = {
    play: async ({ canvasElement }) => {
        await waitFor(() => within(canvasElement).getByText(/Γιαγιά Μαρία/));
    },
};

// The host sees every wish, and how guests will reply.
export const Host: Story = { tags: ['visual-skip'], parameters: asHost };

// Sections the circus has no look for keep the app's own, in the circus's colours, between its own.
export const WithOtherSections: Story = {
    tags: ['visual-mobile-only'],
    args: {
        sections: [
            saved('invitation', { text: 'Σας περιμένουμε!' }),
            saved('dressCode', { note: 'Smart casual' }),
            saved('locations'),
            saved('faq', { items: [{ id: 'q', question: 'Υπάρχει πάρκινγκ;', answer: 'Ναι, δίπλα στην εκκλησία.' }] }),
        ],
    },
};

// The host's own headings, and one they took out.
export const OwnHeadings: Story = {
    tags: ['visual-skip'],
    args: {
        sections: circusSections().map((section) =>
            section.type === 'locations'
                ? { ...section, texts: { heading: 'Πώς θα έρθετε' } }
                : section.type === 'countdown'
                  ? { ...section, data: { ...section.data, label: '' } }
                  : section,
        ),
    },
};

// Everything on it and nothing written yet: a guest sees only what has something to say, a host sees where to write.
const bare = circusEvent({ sessions: [], modules: storyModules(['posts', 'save_my_date', 'rsvp', 'schedule', 'wishbook', 'wishlist']) });
const EMPTY = [
    saved('invitation'),
    saved('parentsPhoto'),
    saved('godparents'),
    savedModule('schedule'),
    saved('locations'),
    saved('gallery'),
    savedModule('wishbook'),
    savedModule('wishlist'),
];
const nothing = { handlers: circusHandlers({ wishes: [], gift: null }) };
export const EmptyGuest: Story = {
    tags: ['visual-mobile-only'],
    args: { event: bare, sections: EMPTY },
    parameters: { app: { event: bare, member: storyMember() }, msw: nothing },
};
export const EmptyHost: Story = {
    tags: ['visual-mobile-only'],
    args: { event: bare, sections: EMPTY },
    parameters: { app: { event: bare, member: storyHostMember }, msw: nothing },
};

// One this version of the app can't read: the page stands, in the app's own look and the design's colours.
export const Unreadable: Story = { tags: ['visual-mobile-only'], args: { pack: { ...keptDesign.pack, format: 99 } } };
