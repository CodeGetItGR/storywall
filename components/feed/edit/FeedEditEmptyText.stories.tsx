import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useMemo, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { useStore } from 'zustand';

import { STORY_THEME, storyDocument, storyInvitationMedia } from '@/.storybook/invitation';
import { FeedEditInvitationSection } from '@/components/feed/edit/FeedEditInvitationSection';
import { FeedLook } from '@/components/feed/layout/FeedLook';
import { InlineTextEditing } from '@/components/saveMyDate/editor/text/InlineTextEditing';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { buildRenderContext } from '@/lib/invitation/render';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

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

// A new FAQ: its answers are open and typed on the page. Tapping the first answer's hint opens the words-only toolbar:
// add and delete, no Bold (KAN-326). The toolbar draws on the page's body, outside the story canvas.
export const Faq: Story = {
    args: { type: 'faq' },
    tags: ['visual-mobile-only'],
    play: async ({ canvasElement }) => {
        const hints = [en.SectionStart.hints.faqAnswer1, el.SectionStart.hints.faqAnswer1];
        const hint = Array.from(canvasElement.querySelectorAll('.smd-text-hint')).find((node) => hints.includes(node.textContent?.trim() ?? ''));
        if (!hint) throw new Error('No answer hint to tap');
        await userEvent.click(hint);
        const toolbar = await within(document.body).findByRole('toolbar');
        const named = (key: 'addText' | 'deleteText' | 'bold') => ({ name: new RegExp(`${en.InvitationEditor[key]}|${el.InvitationEditor[key]}`) });
        await expect(within(toolbar).getByRole('button', named('addText'))).toBeVisible();
        await expect(within(toolbar).getByRole('button', named('deleteText'))).toBeVisible();
        await expect(within(toolbar).queryByRole('button', named('bold'))).toBeNull();
    },
};

// A new schedule, its time and label empty.
export const Program: Story = {
    args: { type: 'program' },
    tags: ['visual-mobile-only'],
};

// A new schedule with icons, its time, label and description empty.
export const ProgramIcons: Story = {
    args: { type: 'programIcons' },
    tags: ['visual-mobile-only'],
};

// Each hint of a block's names on one line, never broken inside a word (KAN-330).
async function expectHintsOnOneLine(canvasElement: HTMLElement) {
    const hints = Array.from(canvasElement.querySelectorAll<HTMLElement>('.couple-profile-block .smd-text-hint'));
    await expect(hints.length).toBeGreaterThan(0);
    for (const hint of hints) await waitFor(() => expect(hint.getClientRects()).toHaveLength(1));
}

// A new couple block on a phone: «Ονοματεπώνυμο» fits its column, never broken inside the word (KAN-330).
export const CoupleNameHints: Story = {
    args: { type: 'coupleProfiles' },
    globals: { viewport: { value: 'mobile' } },
    play: async ({ canvasElement }) => expectHintsOnOneLine(canvasElement),
};

// Tapped: the name being typed in keeps its hint on one line.
export const CoupleNameTyping: Story = {
    args: { type: 'coupleProfiles' },
    globals: { viewport: { value: 'mobile' } },
    play: async (context) => {
        await tapFirstHint(context);
        const typing = await within(context.canvasElement).findByRole('textbox');
        await waitFor(() => expect(typing.getBoundingClientRect().height).toBeLessThan(Number.parseFloat(getComputedStyle(typing).fontSize) * 2));
    },
};
