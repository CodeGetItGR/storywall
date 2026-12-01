import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useMemo, useState } from 'react';
import { userEvent, within } from 'storybook/test';
import { useStore } from 'zustand';

import { STORY_THEME, storyDocument, storyInvitationMedia } from '@/.storybook/invitation';
import { FeedEditInvitationSection } from '@/components/feed/edit/FeedEditInvitationSection';
import { FeedLook } from '@/components/feed/layout/FeedLook';
import { InlineTextEditing } from '@/components/saveMyDate/editor/text/InlineTextEditing';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { buildRenderContext } from '@/lib/invitation/render';

const CREAM = '#f6efe4';

type FeedEditEmptyTextStoryProps = { type: NewSectionType };

// A new block in feed edit mode, its fields still empty, so the host sees their grey hints (KAN-294). The play
// function taps the first hint: the box being typed in keeps the hint's width and wraps it (KAN-325).
function FeedEditEmptyTextStory({ type }: FeedEditEmptyTextStoryProps) {
    const start = useMemo(() => {
        let next = 0;
        const section = createSection(type, 'WEDDING', () => `story-${next++}`);
        // A plain cream background, never a photo behind the text.
        return storyDocument([{ ...section, style: { ...section.style, background: { kind: 'color', color: CREAM } } }]);
    }, [type]);
    const [store] = useState(() => createInvitationEditorStore(start));
    // What the host types goes to the store, as on the feed.
    const document = useStore(store, (state) => state.document);
    const ctx = useMemo(() => buildRenderContext(document, STORY_THEME, storyInvitationMedia), [document]);

    return (
        // As on the feed: the invitation root inside the text editor.
        <InlineTextEditing store={store} document={document} theme={STORY_THEME} eventType="WEDDING" variant="feed">
            <FeedLook ctx={ctx} lang="el" fontFaces="">
                {/* Block */}
                <FeedEditInvitationSection section={document.sections[0]} index={0} ctx={ctx} />
            </FeedLook>
        </InlineTextEditing>
    );
}

// Taps the block's first grey hint, as the host does to start typing.
async function tapFirstHint({ canvasElement }: { canvasElement: HTMLElement }) {
    const hint = canvasElement.querySelector('.smd-text-hint');
    if (!hint) throw new Error('No hint to tap');
    await userEvent.click(hint);
    await within(canvasElement).findByRole('textbox');
}

const meta = {
    title: 'Feed/Edit/FeedEditEmptyText',
    component: FeedEditEmptyTextStory,
    args: { type: 'invitation' },
} satisfies Meta<typeof FeedEditEmptyTextStory>;

export default meta;
type Story = StoryObj<typeof meta>;

// The invitation text, empty, as the host sees it before tapping.
export const InvitationHint: Story = {
    tags: ['visual-mobile-only'],
};

// Tapped: the empty text being typed in shows its hint at full width. Captured on phones and desktop.
export const InvitationTyping: Story = {
    play: tapFirstHint,
};

// An accommodation's empty name, tapped.
export const AccommodationTyping: Story = {
    args: { type: 'accommodation' },
    play: tapFirstHint,
};
