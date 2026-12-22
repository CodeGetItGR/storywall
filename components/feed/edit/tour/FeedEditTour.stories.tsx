import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { FeedEditTour } from '@/components/feed/edit/tour/FeedEditTour';
import type { EditorTourState } from '@/hooks/useEditorTour';
import { FEED_TOUR_STEPS, type FeedTourExtras, type FeedTourStep, type FeedTourStepId } from '@/lib/feedEditTour';

function tourAt(id: FeedTourStepId): EditorTourState<FeedTourStep> {
    const index = FEED_TOUR_STEPS.findIndex((step) => step.id === id);
    return {
        isOpen: true,
        step: FEED_TOUR_STEPS[index],
        index,
        total: FEED_TOUR_STEPS.length,
        isFirst: index === 0,
        isLast: index === FEED_TOUR_STEPS.length - 1,
        start: fn(),
        next: fn(),
        back: fn(),
        close: fn(),
    };
}

// A page with every newer tool (KAN-343).
const ALL_EXTRAS: FeedTourExtras = { addElements: ['spacer', 'link'], heightBar: true, readyTexts: true, fontStyle: true };

const meta = {
    title: 'Feed/Edit/Tour/FeedEditTour',
    component: FeedEditTour,
    parameters: { layout: 'fullscreen' },
    decorators: [
        (Story, { globals }) => (
            <div className="relative h-svh bg-[#f6f2ee]">
                {/* Edit mode's Save, for the step that lights it */}
                <button type="button" data-editor-tour="save" className="absolute top-6 right-6 rounded-full border bg-white px-3.5 py-2 text-sm">
                    {copyFor(globals).InvitationEditor.save}
                </button>
                <Story />
            </div>
        ),
    ],
    args: { tour: tourAt('welcome'), photoTools: [] },
} satisfies Meta<typeof FeedEditTour>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Welcome: Story = {
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals);
        const page = within(canvasElement.ownerDocument.body);
        await expect(page.getByRole('dialog', { name: copy.InvitationEditor.tour.welcomeTitle })).toHaveAccessibleDescription(
            copy.FeedEditor.tour.welcomeBody,
        );
    },
};

// A block's tools: remove, the eye, the drag handle and the bar's settings.
export const SectionTools: Story = {
    args: { tour: tourAt('sectionTools') },
    play: async ({ canvasElement, globals }) => {
        const { sections, sectionSettings } = copyFor(globals).InvitationEditor;
        const rows = within(canvasElement.ownerDocument.body)
            .getAllByRole('listitem')
            .map((row) => row.textContent);
        await expect(rows).toEqual([sections.delete, sections.hide, sections.drag, sectionSettings.open]);
    },
};

// The section tools with the height bar on a block's bottom edge (KAN-343).
export const SectionToolsWithHeightBar: Story = {
    args: { tour: tourAt('sectionTools'), extras: ALL_EXTRAS },
    play: async ({ canvasElement, globals }) => {
        const { sections, sectionSettings, handles } = copyFor(globals).InvitationEditor;
        const rows = within(canvasElement.ownerDocument.body)
            .getAllByRole('listitem')
            .map((row) => row.textContent);
        await expect(rows).toEqual([sections.delete, sections.hide, sections.drag, sectionSettings.open, handles.sectionHeight]);
    },
};

// Add a section with what the + sheet offers besides sections: Space and Link button (KAN-343).
export const AddWithSpaceAndLink: Story = {
    args: { tour: tourAt('add'), extras: ALL_EXTRAS },
    play: async ({ canvasElement, globals }) => {
        const { sections } = copyFor(globals).InvitationEditor;
        const rows = within(canvasElement.ownerDocument.body)
            .getAllByRole('listitem')
            .map((row) => row.textContent);
        await expect(rows).toEqual([sections.addSpacer, sections.addLink]);
    },
};

// Edit text with the invitation text's ready-made texts (KAN-343).
export const TextWithReadyTexts: Story = {
    args: { tour: tourAt('text'), extras: ALL_EXTRAS },
    play: async ({ canvasElement, globals }) => {
        const { readyTexts } = copyFor(globals).FeedLayout;
        const rows = within(canvasElement.ownerDocument.body)
            .getAllByRole('listitem')
            .map((row) => row.textContent);
        await expect(rows).toEqual([readyTexts.title]);
    },
};

// Themes with the font style under the picked design (KAN-343).
export const ThemesWithFontStyle: Story = {
    args: { tour: tourAt('themes'), extras: ALL_EXTRAS },
    play: async ({ canvasElement, globals }) => {
        const { themeStyle } = copyFor(globals).InvitationEditor;
        const rows = within(canvasElement.ownerDocument.body)
            .getAllByRole('listitem')
            .map((row) => row.textContent);
        await expect(rows).toEqual([themeStyle.fontStyle]);
    },
};

// Every photo tool the feed editor has.
export const PhotosAllTools: Story = {
    args: { tour: tourAt('photos'), photoTools: ['change', 'delete', 'move', 'zoomIn', 'zoomOut', 'addPhotos'] },
    play: async ({ canvasElement, globals }) => {
        const { photos } = copyFor(globals).InvitationEditor;
        const rows = within(canvasElement.ownerDocument.body)
            .getAllByRole('listitem')
            .map((row) => row.textContent);
        await expect(rows).toEqual([photos.change, photos.gallery.delete, photos.move, photos.zoomIn, photos.zoomOut, photos.gallery.add]);
    },
};

// A page with only a Photo section: the camera alone.
export const PhotosCameraOnly: Story = {
    args: { tour: tourAt('photos'), photoTools: ['change'] },
};

// The last step lights Save.
export const SaveLast: Story = {
    args: { tour: tourAt('save') },
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals);
        const page = within(canvasElement.ownerDocument.body);
        await expect(page.getByRole('dialog', { name: copy.FeedEditor.tour.saveTitle })).toBeInTheDocument();
        await expect(page.getByRole('button', { name: copy.InvitationEditor.tour.done })).toBeInTheDocument();
    },
};
