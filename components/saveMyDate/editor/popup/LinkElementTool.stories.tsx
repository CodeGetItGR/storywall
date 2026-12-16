import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale } from 'next-intl';
import { useMemo, useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { useStore } from 'zustand';

import { copyFor } from '@/.storybook/copy';
import { STORY_THEME, storyInvitationMedia, storySection } from '@/.storybook/invitation';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { feedCanvasTools } from '@/components/feed/edit/feedCanvasTools';
import { FeedEditBlock } from '@/components/feed/edit/FeedEditBlock';
import { FeedEditInvitationSection } from '@/components/feed/edit/FeedEditInvitationSection';
import { FeedLook } from '@/components/feed/layout/FeedLook';
import { feedBlockControls } from '@/lib/feedEditing';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { feedPageTheme } from '@/lib/feedPageTheme';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import type { InvitationElement } from '@/lib/invitation/elements';
import { eventFieldLinks } from '@/lib/invitation/eventData';
import { buildRenderContext } from '@/lib/invitation/render';
import { pageToneProps, pageToneStyle } from '@/lib/pageTone';

const noop = () => {};
const ACTIONS = { onToggleVisible: noop, onDelete: noop, onOpenSettings: noop, onMenuOpenChange: noop };

type StoryProps = { link: InvitationElement };

// A feed block in edit mode with what the "+" adds at its end: a 40px spacer, then a link button (KAN-336,
// KAN-337). The text can be typed, the address saved and the spacer sized.
function AddedElementsBlock({ link }: StoryProps) {
    const locale = useLocale();
    const [store] = useState(() => {
        const base = defaultFeedLayout();
        const section = storySection('dressCode');
        const elements: InvitationElement[] = [...section.elements, { id: 'story-spacer', kind: 'spacer', height: 40 }, link];
        return createInvitationEditorStore({ ...base, themeId: 'story', sections: [...base.sections, { ...section, elements }] });
    });
    const document = useStore(store, (state) => state.document);
    const ctx = useMemo(
        () => ({
            ...buildRenderContext(document, STORY_THEME, storyInvitationMedia),
            canvasTools: feedCanvasTools({
                edit: store.getState().edit,
                onRemoveElement: noop,
                onRemovePhoto: noop,
                fieldLinks: eventFieldLinks('e1'),
            }),
        }),
        [document, store],
    );
    const { tone } = feedPageTheme(null, undefined, null);
    const index = document.sections.length - 1;
    const current = document.sections[index];

    return (
        <div {...pageToneProps(tone)} style={pageToneStyle(tone)}>
            <FeedLook ctx={ctx} lang={locale} fontFaces="">
                <FeedEditBlock
                    section={current}
                    name={current.name}
                    controls={feedBlockControls(document.sections, current, { rsvpMoves: true })}
                    hasSettings
                    actions={ACTIONS}
                >
                    <FeedEditInvitationSection section={current} index={index} ctx={ctx} />
                </FeedEditBlock>
            </FeedLook>
        </div>
    );
}

const meta = {
    title: 'SaveMyDate/Editor/LinkElementTool',
    component: AddedElementsBlock,
    parameters: { layout: 'fullscreen' },
    decorators: [
        (Story) => (
            <div className="mx-auto max-w-2xl bg-white pb-6">
                <Story />
            </div>
        ),
    ],
    args: { link: { id: 'story-link', kind: 'link', text: '', url: '' } },
} satisfies Meta<typeof AddedElementsBlock>;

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
