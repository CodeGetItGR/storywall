import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useQueryClient } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { type ReactNode, useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyEvent, storyHostMember, storyModules, storyPhotos, storySession } from '@/.storybook/fixtures';
import { storyGraduates } from '@/.storybook/invitation';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { circusEvent, circusHandlers, circusLayout, saved, savedModule } from '@/components/designs/feed/designedFeedData';
import { FeedEditTop } from '@/components/feed/edit/FeedEditTop';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import { LazyInvitationRsvpPicture } from '@/components/feed/rsvp/LazyInvitationRsvp';
import type { EventDetailResponseDto, FeedLayoutDto } from '@/lib/api/types';
import type { FeedEditScope } from '@/lib/feedEditing';
import { coverGraduates } from '@/lib/feedGraduates';
import { defaultFeedLayout, feedLayoutKeys } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { createSection } from '@/lib/invitation/newSection';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { Graduate, InvitationSection } from '@/lib/invitation/sections';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

// Stand-ins for today's feed blocks; their own stories cover how they look.
const Box = ({ label }: { label: string }) => <div className="mx-4 my-3 rounded-xl bg-surface-muted p-4 text-sm text-ink">{label}</div>;

const PHOTOS: Record<string, string> = {
    florals: '/images/post-florals.png',
    cake: '/images/post-cake.png',
    flowers: '/images/post-flowers.png',
    ...Object.fromEntries([1, 2, 3].map((n) => [`m-grad-${n}`, `/storybook-assets/graduation/grad-${n}.webp`])),
};

// The saved layout, already in the cache when edit mode opens.
function Saved({
    event,
    sections,
    sectionsFirst,
    graduates,
    layout: whole,
    children,
}: Pick<EditArgs, 'event' | 'sections' | 'sectionsFirst' | 'graduates' | 'layout'> & { children: ReactNode }) {
    const queryClient = useQueryClient();
    useState(() => {
        const base = defaultFeedLayout();
        const [cover, ...rest] = base.sections;
        const ownSections = [graduates && cover.type === 'feedCover' ? { ...cover, data: { ...cover.data, graduates } } : cover, ...rest];
        const layout: FeedLayoutDto = {
            themeSlug: null,
            revision: 1,
            document: { ...base, sections: sectionsFirst ? [ownSections[0], ...sections, ...ownSections.slice(1)] : [...ownSections, ...sections] },
            design: null,
            imageUrls: PHOTOS,
            updatedAt: '2026-06-01T10:00:00Z',
        };
        queryClient.setQueryData(feedLayoutKeys.detail(event.id), whole ?? layout);
        return true;
    });
    return <FeedEditorFlagProvider enabled>{children}</FeedEditorFlagProvider>;
}

type EditArgs = {
    event: EventDetailResponseDto;
    sections: InvitationSection[];
    // The sections come right after the cover, above the feed's own blocks.
    sectionsFirst?: boolean;
    // All of the saved layout, instead of the sections.
    layout?: FeedLayoutDto;
    scope: FeedEditScope;
    // A Graduation event's graduates on the cover: the cover draws them, with edit mode's tools (KAN-306).
    graduates?: Graduate[];
    // RSVP as the page passes it; none leaves the block's name in its place.
    rsvp?: ReactNode;
};

function EditStory({ event, sections, sectionsFirst, layout, scope, graduates, rsvp = null }: EditArgs) {
    const graduatesCover = (editing: boolean) =>
        function GraduatesCover(_topArt: unknown, coverSection: InvitationSection, top: FeedCoverTop) {
            return (
                <FeedCoverBlock
                    event={event}
                    isHost={editing}
                    wishlist={false}
                    editing={editing}
                    graduates={coverGraduates(coverSection)}
                    graduatesCtx={top.ctx}
                    onAddGraduate={top.onAddGraduate}
                    graduatePhotoTool={top.graduatePhotoTool}
                />
            );
        };
    return (
        <Saved event={event} sections={sections} sectionsFirst={sectionsFirst} graduates={graduates} layout={layout}>
            <FeedEditTop
                event={event}
                scope={scope}
                guest={{
                    cover: graduates ? graduatesCover(false) : <FeedCoverBlock event={event} isHost={false} wishlist={false} />,
                    rsvp: <Box label="RSVP" />,
                }}
                onDone={fn()}
                onSocialFeed={fn()}
                cover={graduates ? graduatesCover(true) : <FeedCoverBlock event={event} isHost wishlist={false} editing />}
                rsvp={rsvp}
            />
        </Saved>
    );
}

const withSaveMyDate = storyEvent({ modules: storyModules(['posts', 'stories', 'save_my_date']) });

// Edit mode is always the Invitation (KAN-344).
const meta = {
    title: 'Feed/Edit/FeedEditTop',
    component: EditStory,
    args: { event: withSaveMyDate, sections: [], scope: 'all' },
    parameters: { layout: 'fullscreen', app: { event: withSaveMyDate, member: storyHostMember } },
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/invitation-*', () => HttpResponse.json([])),
            http.get('*/gift-account', () => new HttpResponse(null, { status: 404 })),
        );
    },
    decorators: [
        withAppContext,
        (Story) => (
            <div className="mx-auto max-w-2xl bg-event pb-6">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof EditStory>;

export default meta;
type Story = StoryObj<typeof meta>;

// Invitation mode: a Save my date block, and a module block with its tools inside the card.
const withModules = storyEvent({ modules: storyModules(['posts', 'stories', 'save_my_date', 'quiz_polls']) });

export const InvitationMode: Story = {
    args: {
        event: withModules,
        sections: [{ ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' }, feedModuleSection('quiz_polls', () => 'quiz')],
    },
    parameters: { app: { event: withModules, member: storyHostMember } },
};

// The RSVP form loads in its own file, which can take over a second on a busy machine.
const waitForRsvpForm: Story['play'] = async ({ canvasElement, globals }) => {
    await within(canvasElement).findByText(copyFor(globals).RsvpPrompt.hostNote, {}, { timeout: 10_000 });
};

// RSVP: the form as guests see it, with room for its tools. It can't be filled in while editing.
const withRsvp = storyEvent({ sessions: [], modules: storyModules(['posts', 'stories', 'save_my_date', 'rsvp']) });

export const InvitationModeRsvp: Story = {
    args: { event: withRsvp, rsvp: <LazyInvitationRsvpPicture event={withRsvp} note /> },
    parameters: { app: { event: withRsvp, member: storyHostMember } },
    play: waitForRsvpForm,
};

// The Schedule block: the timeline under its tools, the card with no sessions, and neither in the preview as guests see it.
const withSchedule = (sessions: EventDetailResponseDto['sessions']) =>
    storyEvent({ sessions, modules: storyModules(['posts', 'stories', 'save_my_date', 'schedule']) });

export const InvitationModeSchedule: Story = {
    args: { event: withSchedule([storySession()]), sections: [feedModuleSection('schedule', () => 'schedule')] },
};

export const InvitationModeNoSessions: Story = {
    args: { event: withSchedule([]), sections: [feedModuleSection('schedule', () => 'schedule')] },
};

export const InvitationModeNoSessionsPreview: Story = {
    ...InvitationModeNoSessions,
    play: async ({ canvasElement, globals }) => {
        await userEvent.click(await within(canvasElement).findByRole('button', { name: copyFor(globals).InvitationEditor.preview }));
    },
};

// A section with nothing in it yet is barely taller than its tools: they keep off Add section.
export const InvitationModeShortSection: Story = {
    args: {
        sections: [
            {
                ...createSection('gallery', 'WEDDING', () => 'gallery'),
                data: { title: '', images: [], layout: 'grid', shape: 'roundedSquare' },
            } as InvitationSection,
        ],
        sectionsFirst: true,
    },
};

// The same, selected: its tools show, and the bar's ⚙ is on.
export const InvitationModeSelected: Story = {
    ...InvitationModeShortSection,
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor;
        await userEvent.click(await within(canvasElement).findByRole('group', { name: copy.sectionNames.gallery }));
        await expect(within(canvasElement.ownerDocument.body).getByRole('button', { name: copy.sectionSettings.open })).toBeEnabled();
    },
};

// Save my date sections start below their tools, a full-width photo too.
export const InvitationModeSections: Story = {
    args: {
        sections: [
            SAMPLE_SECTIONS.coupleNames,
            { ...SAMPLE_SECTIONS.photo, data: { photo: { source: 'media', mediaId: 'florals' }, imageY: 50 } },
            SAMPLE_SECTIONS.footer,
        ] as InvitationSection[],
    },
};

// A cover photo, at 360 px.
export const Narrow: Story = {
    args: {
        event: storyEvent({ modules: withSaveMyDate.modules, coverMedia: storyPhotos[0] }),
        sections: [{ ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' }],
    },
    tags: ['visual-mobile-only'],
    decorators: [
        (Story) => (
            <div className="w-[360px]">
                <Story />
            </div>
        ),
    ],
};

// A Graduation event's top in edit mode (KAN-306): each graduate's photo with its change and delete, and the camera on
// a graduate without a photo.
const graduation = storyEvent({ eventType: 'GRADUATION', modules: withSaveMyDate.modules });
const GRADUATES = [...storyGraduates(3), ...storyGraduates(5, false).slice(3)];

export const InvitationModeGraduates: Story = {
    args: { event: graduation, graduates: GRADUATES },
    parameters: { app: { event: graduation, member: storyHostMember } },
};

export const InvitationModeGraduatesNarrow: Story = {
    ...InvitationModeGraduates,
    tags: ['visual-mobile-only'],
    decorators: [
        (Story) => (
            <div className="w-[375px]">
                <Story />
            </div>
        ),
    ],
};

// No graduates yet: the top adds the first one.
export const InvitationModeGraduatesEmpty: Story = {
    args: { event: graduation, graduates: [] },
    parameters: { app: { event: graduation, member: storyHostMember } },
};

// The empty top's add: a blank graduate on the top, open in the cover's settings with its name and a fun fact typed.
export const InvitationModeGraduatesAdded: Story = {
    ...InvitationModeGraduatesEmpty,
    tags: ['visual-mobile-only'],
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor.sectionSettings;
        await userEvent.click(await within(canvasElement).findByRole('button', { name: copy.addGraduate }));
        const sheet = within(await waitForOpen('dialog'));
        await userEvent.type(sheet.getByLabelText(copy.name), 'Ελένη Παπαδοπούλου');
        await userEvent.click(sheet.getByRole('button', { name: copy.addFunFact }));
        await userEvent.type(sheet.getByLabelText('1.'), 'Παίζει κιθάρα');
        await userEvent.tab();
    },
};

// A new event with no theme (KAN-346): edit mode shows the default look the invitation has.
const newEvent = storyEvent({
    createdAt: EVERY_SECTION_SINCE,
    coverMedia: null,
    modules: storyModules(['posts', 'stories', 'save_my_date', 'rsvp']),
});

export const InvitationModeDefaultLook: Story = {
    args: {
        event: newEvent,
        sections: [SAMPLE_SECTIONS.invitation as InvitationSection, SAMPLE_SECTIONS.locations as InvitationSection],
        sectionsFirst: true,
        rsvp: <LazyInvitationRsvpPicture event={newEvent} note />,
    },
    parameters: { app: { event: newEvent, member: storyHostMember } },
    play: waitForRsvpForm,
};

// An invitation with a design made of files (KAN-363): the design's own page, with each section's tools around it.
const circus = circusEvent();

export const InvitationModeDesign: Story = {
    args: { event: circus, layout: circusLayout(), rsvp: <LazyInvitationRsvpPicture event={circus} note /> },
    parameters: { app: { event: circus, member: storyHostMember } },
    beforeEach({ msw }) {
        msw.use(...circusHandlers());
    },
    play: waitForRsvpForm,
};

// Its parents, selected, with a name still to be typed.
export const InvitationModeDesignSelected: Story = {
    ...InvitationModeDesign,
    args: { ...InvitationModeDesign.args, layout: circusLayout([saved('parentsPhoto'), saved('gift', { accountHolder: 'Άννα Παπαδοπούλου' })]) },
    play: async ({ canvasElement, globals }) => {
        await userEvent.click(await within(canvasElement).findByRole('group', { name: copyFor(globals).InvitationEditor.sectionNames.parentsPhoto }));
    },
};

// Sections with nothing in them yet: what the host fills them with.
const newCircus = circusEvent({
    schedule: { ...circus.schedule, startAt: null },
    sessions: [],
    location: { name: null, address: null, mapsUrl: null },
    coverMedia: null,
});

export const InvitationModeDesignEmpty: Story = {
    ...InvitationModeDesign,
    args: {
        event: newCircus,
        layout: circusLayout([
            saved('countdown'),
            savedModule('schedule'),
            saved('locations'),
            saved('gallery', { images: [] }),
            savedModule('wishlist'),
        ]),
    },
    parameters: { app: { event: newCircus, member: storyHostMember } },
    beforeEach({ msw }) {
        msw.use(...circusHandlers({ gift: null, wishes: [] }));
    },
    play: undefined,
};

// As guests see it.
export const InvitationModeDesignPreview: Story = {
    ...InvitationModeDesign,
    play: async ({ canvasElement, globals }) => {
        await userEvent.click(await within(canvasElement).findByRole('button', { name: copyFor(globals).InvitationEditor.preview }));
    },
};
