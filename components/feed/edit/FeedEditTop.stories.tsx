import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useQueryClient } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { type ReactNode, useState } from 'react';
import { fn, userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyEvent, storyHostMember, storyModules, storyPhotos, storySession } from '@/.storybook/fixtures';
import { storyGraduates } from '@/.storybook/invitation';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { FeedEditTop } from '@/components/feed/edit/FeedEditTop';
import { EventDescription } from '@/components/feed/EventDescription';
import { EventInfo } from '@/components/feed/EventInfo';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import type { EventDetailResponseDto, FeedLayoutDto } from '@/lib/api/types';
import type { FeedEditScope } from '@/lib/feedEditing';
import { coverGraduates } from '@/lib/feedGraduates';
import { defaultFeedLayout, feedLayoutKeys } from '@/lib/feedLayout';
import type { FeedPageMode } from '@/lib/feedMode';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { createFeedModeSection } from '@/lib/feedSections';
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

const sectionsWith = (promptText: string): InvitationSection[] => [
    createFeedModeSection('feedSchedule', () => 'schedule'),
    { ...createFeedModeSection('feedPrompt', () => 'prompt'), data: { text: promptText } } as InvitationSection,
    {
        ...createFeedModeSection('feedPinned', () => 'pinned'),
        data: { photos: Object.keys(PHOTOS).map((mediaId) => ({ id: mediaId, image: { source: 'media', mediaId } })) },
    } as InvitationSection,
];

// The saved layout, already in the cache when edit mode opens.
function Saved({ event, sections, sectionsFirst, graduates, children }: Pick<EditArgs, 'event' | 'sections' | 'sectionsFirst' | 'graduates'> & { children: ReactNode }) {
    const queryClient = useQueryClient();
    useState(() => {
        const base = defaultFeedLayout();
        const [cover, ...rest] = base.sections;
        const ownSections = [
            graduates && cover.type === 'feedCover' ? { ...cover, data: { ...cover.data, graduates } } : cover,
            ...rest,
        ];
        const layout: FeedLayoutDto = {
            themeSlug: null,
            revision: 1,
            document: { ...base, sections: sectionsFirst ? [ownSections[0], ...sections, ...ownSections.slice(1)] : [...ownSections, ...sections] },
            design: null,
            imageUrls: PHOTOS,
            updatedAt: '2026-06-01T10:00:00Z',
        };
        queryClient.setQueryData(feedLayoutKeys.detail(event.id), layout);
        return true;
    });
    return <FeedEditorFlagProvider enabled>{children}</FeedEditorFlagProvider>;
}

type EditArgs = {
    event: EventDetailResponseDto;
    sections: InvitationSection[];
    // The sections come right after the cover, above the feed's own blocks.
    sectionsFirst?: boolean;
    mode: FeedPageMode;
    scope: FeedEditScope;
    // A Graduation event's graduates on the cover: the cover draws them, with edit mode's tools (KAN-306).
    graduates?: Graduate[];
};

function EditStory({ event, sections, sectionsFirst, mode, scope, graduates }: EditArgs) {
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
        <Saved event={event} sections={sections} sectionsFirst={sectionsFirst} graduates={graduates}>
            <FeedEditTop
                event={event}
                mode={mode}
                scope={scope}
                guest={{
                    cover: graduates ? graduatesCover(false) : <FeedCoverBlock event={event} isHost={false} wishlist={false} />,
                    rsvp: <Box label="RSVP" />,
                }}
                onDone={fn()}
                cover={graduates ? graduatesCover(true) : <FeedCoverBlock event={event} isHost wishlist={false} editing />}
                dateRow={<EventInfo date={Date.UTC(2026, 6, 4)} place="Rhodes" className="mt-3 w-full px-4" />}
                stories={<Box label="Stories" />}
                description={<EventDescription eventId={event.id} description={event.description ?? ''} keepShown />}
                // In Invitation mode it has tools: none here, so it is drawn by its name.
                rsvp={mode === 'invitation' ? null : <Box label="RSVP" />}
            />
        </Saved>
    );
}

const withSaveMyDate = storyEvent({ modules: storyModules(['posts', 'stories', 'save_my_date']) });

// Also shows how each feed section sits under its tools.
const meta = {
    title: 'Feed/Edit/FeedEditTop',
    component: EditStory,
    args: { event: withSaveMyDate, sections: [], mode: 'feed', scope: 'all' },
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

// Feed mode: its sections under the stories, each with its tools, then Add section.
export const FeedMode: Story = {
    render: (args, { globals }) => <EditStory {...args} sections={sectionsWith(copyFor(globals).FeedSections.prompt.placeholder)} />,
};

// Invitation mode: a Save my date block, and a module block with its tools inside the card.
const withModules = storyEvent({ modules: storyModules(['posts', 'stories', 'save_my_date', 'quiz_polls']) });

export const InvitationMode: Story = {
    args: {
        event: withModules,
        mode: 'invitation',
        sections: [{ ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' }, feedModuleSection('quiz_polls', () => 'quiz')],
    },
    parameters: { app: { event: withModules, member: storyHostMember } },
};

// The Schedule block: the timeline under its tools, the card with no sessions, and neither in the preview as guests see it.
const withSchedule = (sessions: EventDetailResponseDto['sessions']) => storyEvent({ sessions, modules: storyModules(['posts', 'stories', 'save_my_date', 'schedule']) });

export const InvitationModeSchedule: Story = {
    args: { event: withSchedule([storySession()]), mode: 'invitation', sections: [feedModuleSection('schedule', () => 'schedule')] },
};

export const InvitationModeNoSessions: Story = {
    args: { event: withSchedule([]), mode: 'invitation', sections: [feedModuleSection('schedule', () => 'schedule')] },
};

export const InvitationModeNoSessionsPreview: Story = {
    ...InvitationModeNoSessions,
    play: async ({ canvasElement, globals }) => {
        await userEvent.click(await within(canvasElement).findByRole('button', { name: copyFor(globals).InvitationEditor.preview }));
    },
};

export const FeedModeNoSessions: Story = {
    args: { event: withSchedule([]), sections: [createFeedModeSection('feedSchedule', () => 'schedule')] },
};

// A section with nothing in it yet is barely taller than its tools: they keep off Add section and the description's own.
export const InvitationModeShortSection: Story = {
    args: {
        mode: 'invitation',
        sections: [{ ...createSection('gallery', 'WEDDING', () => 'gallery'), data: { title: '', images: [], layout: 'grid', shape: 'roundedSquare' } } as InvitationSection],
        sectionsFirst: true,
    },
};

// The same, its dropdown open.
export const InvitationModeShortSectionMenu: Story = {
    ...InvitationModeShortSection,
    play: async ({ canvasElement, globals }) => {
        const { options } = copyFor(globals).InvitationEditor.sections;
        await userEvent.click((await within(canvasElement).findAllByRole('button', { name: options }))[0]);
        await waitForOpen('menu');
    },
};

// Save my date sections start below their tools, a full-width photo too.
export const InvitationModeSections: Story = {
    args: {
        mode: 'invitation',
        sections: [
            SAMPLE_SECTIONS.coupleNames,
            { ...SAMPLE_SECTIONS.photo, data: { photo: { source: 'media', mediaId: 'florals' }, imageY: 50 } },
            SAMPLE_SECTIONS.footer,
        ] as InvitationSection[],
    },
};

// A description starts below its eye and name.
export const InvitationModeDescription: Story = {
    args: {
        mode: 'invitation',
        event: storyEvent({
            modules: withSaveMyDate.modules,
            description: 'Join us for a summer wedding by the sea. Dinner starts at sunset, and the dancing goes on until the morning boat.',
        }),
    },
};

const withoutSaveMyDate = storyEvent({ modules: storyModules(['posts', 'stories', 'rsvp']) });

// A cover photo, at 360 px.
export const FeedModeNarrow: Story = {
    args: { event: storyEvent({ modules: withSaveMyDate.modules, coverMedia: storyPhotos[0] }) },
    tags: ['visual-mobile-only'],
    decorators: [
        (Story) => (
            <div className="w-[360px]">
                <Story />
            </div>
        ),
    ],
    render: (args, { globals }) => <EditStory {...args} sections={sectionsWith(copyFor(globals).FeedSections.prompt.placeholder)} />,
};

// Without Save my date, on the one page: no Theme, and tools on the feed sections only.
export const WithoutSaveMyDate: Story = {
    args: { event: withoutSaveMyDate, mode: 'single', scope: 'feedSections' },
    parameters: { app: { event: withoutSaveMyDate, member: storyHostMember } },
    render: (args, { globals }) => (
        <EditStory {...args} sections={[sectionsWith(copyFor(globals).FeedSections.prompt.placeholder)[1], createFeedModeSection('feedPinned')]} />
    ),
};

// The eye: as guests will see it, the hidden section gone with the tools.
export const Preview: Story = {
    render: (args, { globals }) => {
        const [schedule, prompt, pinned] = sectionsWith(copyFor(globals).FeedSections.prompt.placeholder);
        return <EditStory {...args} sections={[schedule, { ...prompt, visible: false }, pinned]} />;
    },
    play: async ({ canvasElement, globals }) => {
        await userEvent.click(await within(canvasElement).findByRole('button', { name: copyFor(globals).InvitationEditor.preview }));
    },
};

// Just added: nothing to show yet, so each one is drawn by its name.
export const FeedModeEmptySections: Story = {
    args: { sections: [createFeedModeSection('feedPrompt', () => 'prompt'), createFeedModeSection('feedPinned', () => 'pinned')] },
};

// A Graduation event's top in edit mode (KAN-306): each graduate's photo with its change and delete, and the camera on
// a graduate without a photo.
const graduation = storyEvent({ eventType: 'GRADUATION', modules: withSaveMyDate.modules });
const GRADUATES = [...storyGraduates(3), ...storyGraduates(5, false).slice(3)];

export const InvitationModeGraduates: Story = {
    args: { event: graduation, mode: 'invitation', graduates: GRADUATES },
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
    args: { event: graduation, mode: 'invitation', graduates: [] },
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
