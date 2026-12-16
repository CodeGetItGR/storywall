import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { EditorTourPhotoRows } from '@/components/saveMyDate/editor/tour/EditorTourPhotoRows';

const meta = {
    title: 'SaveMyDate/Editor/Tour/EditorTourPhotoRows',
    component: EditorTourPhotoRows,
    decorators: [
        (Story) => (
            <div className="w-87.5 bg-white p-4 text-[#24262a]">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof EditorTourPhotoRows>;

export default meta;
type Story = StoryObj<typeof meta>;

// An invitation with a frame and a photo section: every photo tool, each with its icon.
export const AllTools: Story = {
    args: { tools: ['change', 'move', 'zoomIn', 'zoomOut', 'resize', 'band'] },
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor;
        const rows = within(canvasElement)
            .getAllByRole('listitem')
            .map((row) => row.textContent);
        await expect(rows).toEqual([
            copy.photos.change,
            copy.photos.move,
            copy.photos.zoomIn,
            copy.photos.zoomOut,
            copy.handles.resize,
            copy.photos.moveBand,
        ]);
    },
};

// No frame: only the camera and the photo section's up and down.
export const NoFrame: Story = {
    args: { tools: ['change', 'band'] },
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor;
        const rows = within(canvasElement)
            .getAllByRole('listitem')
            .map((row) => row.textContent);
        await expect(rows).toEqual([copy.photos.change, copy.photos.moveBand]);
    },
};
