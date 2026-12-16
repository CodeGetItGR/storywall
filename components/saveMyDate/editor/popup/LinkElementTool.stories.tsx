import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { useStore } from 'zustand';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyDraft, withEditorScreen } from '@/.storybook/editor';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { EditorCanvas } from '@/components/saveMyDate/editor/EditorCanvas';
import { CanvasHandles } from '@/components/saveMyDate/editor/handles/CanvasHandles';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import type { InvitationElement } from '@/lib/invitation/elements';

const draft = storyDraft();

// The first section with what the "+" adds at its end: a 40px spacer, then a link button (KAN-336, KAN-337).
function withAdded(link: InvitationElement): InvitationDocument {
    const [first] = draft.document.sections;
    const elements: InvitationElement[] = [...first.elements, { id: 'story-spacer', kind: 'spacer', height: 40 }, link];
    return { ...draft.document, sections: [{ ...first, elements } as typeof first] };
}

type StoryProps = { link: InvitationElement };

// The host's canvas on an editor store, so the text can be typed, the address saved and the spacer sized.
function AddedElementsCanvas({ link }: StoryProps) {
    const [store] = useState(() => createInvitationEditorStore(withAdded(link)));
    const document = useStore(store, (state) => state.document);
    return (
        <div className="smd-editor flex h-full">
            <CanvasHandles store={store}>
                <EditorCanvas document={document} theme={draft.theme} media={draft.media} />
            </CanvasHandles>
        </div>
    );
}

const meta = {
    title: 'SaveMyDate/Editor/LinkElementTool',
    component: AddedElementsCanvas,
    decorators: [withEditorScreen, withAppContext],
    parameters: { layout: 'fullscreen' },
    args: { link: { id: 'story-link', kind: 'link', text: '', url: '' } },
} satisfies Meta<typeof AddedElementsCanvas>;

export default meta;
type Story = StoryObj<typeof meta>;

// Just added: the button shows what guests see until the host types its text; the 🔗 is grey with no address.
export const JustAdded: Story = {
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor;
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('textbox', { name: copy.sectionSettings.buttonText })).toBeInTheDocument();
        await expect(canvas.getByRole('slider', { name: copy.handles.spacerHeight })).toBeInTheDocument();
    },
};

// A button with its text and address.
export const Filled: Story = {
    args: { link: { id: 'story-link', kind: 'link', text: 'Λίστα γάμου', url: 'https://example.com' } },
};

// The 🔗 opens the popup with the address.
export const AddressOpen: Story = {
    tags: ['visual-skip'],
    args: { link: { id: 'story-link', kind: 'link', text: 'Λίστα γάμου', url: 'https://example.com' } },
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor;
        const tools = within(canvasElement).getByRole('textbox', { name: copy.sectionSettings.buttonText }).closest('.wedart-link-el') as HTMLElement;
        await userEvent.click(within(tools).getByRole('button', { name: copy.sectionSettings.link }));
        const popup = await waitForOpen('dialog');
        await expect(within(popup).getByRole('textbox')).toHaveValue('https://example.com');
    },
};
