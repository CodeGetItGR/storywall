import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { AddSectionSheet } from '@/components/saveMyDate/editor/sections/AddSectionSheet';
import { SAMPLE_DOCUMENT } from '@/lib/invitation/samples';
import { addableSectionTypes } from '@/lib/invitation/sectionRules';

// Everything a wedding may add, before any section is on the page.
const weddingTypes = addableSectionTypes({ ...SAMPLE_DOCUMENT, sections: [] }, 'WEDDING', 'host');

const meta = {
    title: 'SaveMyDate/Editor/Sections/AddSectionSheet',
    component: AddSectionSheet,
    args: { open: true, types: weddingTypes, elementKinds: ['spacer', 'link'], onAdd: fn(), onAddElement: fn(), onClose: fn() },
} satisfies Meta<typeof AddSectionSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    play: async () => {
        await expect(await waitForOpen('dialog')).toBeVisible();
    },
};

// The "+" above the first section: no section above it to take a spacer or link button.
export const AboveFirstSection: Story = {
    args: { elementKinds: [] },
    play: async ({ globals }) => {
        const dialog = await waitForOpen('dialog');
        await expect(within(dialog).queryByRole('button', { name: copyFor(globals).InvitationEditor.sections.addSpacer })).toBeNull();
    },
};

// Every section is on the page already.
export const NothingToAdd: Story = {
    args: { types: [] },
    play: async ({ globals }) => {
        const dialog = await waitForOpen('dialog');
        await expect(within(dialog).getByText(copyFor(globals).InvitationEditor.sections.nothingToAdd)).toBeVisible();
    },
};

// The sheet only reports the pick; the editor adds the section.
export const Pick: Story = {
    tags: ['visual-skip'],
    play: async ({ args, globals }) => {
        const dialog = await waitForOpen('dialog');
        await userEvent.click(within(dialog).getByRole('button', { name: copyFor(globals).InvitationEditor.sectionNames.photo }));
        await expect(args.onAdd).toHaveBeenCalledWith('photo');
    },
};

// A spacer or link button goes to the end of the section above the "+" (KAN-336, KAN-337); the sheet reports the pick.
export const PickSpacer: Story = {
    tags: ['visual-skip'],
    play: async ({ args, globals }) => {
        const dialog = await waitForOpen('dialog');
        await userEvent.click(within(dialog).getByRole('button', { name: copyFor(globals).InvitationEditor.sections.addSpacer }));
        await expect(args.onAddElement).toHaveBeenCalledWith('spacer');
    },
};
