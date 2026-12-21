import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale } from 'next-intl';
import { useMemo, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { useStore } from 'zustand';

import { copyFor } from '@/.storybook/copy';
import { STORY_THEME, storyInvitationMedia, storySection } from '@/.storybook/invitation';
import { feedCanvasTools } from '@/components/feed/edit/feedCanvasTools';
import { FeedEditBlock } from '@/components/feed/edit/FeedEditBlock';
import { FeedEditInvitationSection } from '@/components/feed/edit/FeedEditInvitationSection';
import { FeedSectionHeightHandle } from '@/components/feed/edit/FeedSectionHeightHandle';
import { FeedLook } from '@/components/feed/layout/FeedLook';
import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import { feedBlockControls } from '@/lib/feedEditing';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { FEED_BLOCK_FALLBACK_STYLE } from '@/lib/feedThemeStyles';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { eventFieldLinks } from '@/lib/invitation/eventData';
import { buildRenderContext } from '@/lib/invitation/render';
import type { InvitationSection as Section } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';

const noop = () => {};
const ACTIONS = { onToggleVisible: noop, onDelete: noop, onOpenSettings: noop, onMenuOpenChange: noop };
// No theme pictures: the blocks sit on the feed's plain colours.
const PLAIN: ThemeDesign = {
    ...STORY_THEME,
    backgrounds: {
        top: { mode: 'cover', stableRepeat: false },
        content: { mode: 'cover', stableRepeat: false },
        extra: { mode: 'cover', stableRepeat: false },
    },
};

type HeightStoryProps = {
    section: Section;
    // As guests see it, without the tools.
    guest?: boolean;
};

// One Save my date block of the feed in edit mode, with its height bar working (KAN-340), and the block after it, so
// the bar's place on the edge between them shows.
function HeightStory({ section, guest = false }: HeightStoryProps) {
    const locale = useLocale();
    const [store] = useState(() =>
        createInvitationEditorStore({ ...defaultFeedLayout(), themeId: 'story', sections: [...defaultFeedLayout().sections, section] }),
    );
    const document = useStore(store, (state) => state.document);
    const ctx = useMemo(() => {
        const built = { ...buildRenderContext(document, PLAIN, storyInvitationMedia), ownBackgrounds: true, centerText: true, savedHeights: true };
        if (guest) return built;
        return {
            ...built,
            canvasTools: feedCanvasTools({
                edit: store.getState().edit,
                onRemoveElement: noop,
                onRemovePhoto: noop,
                fieldLinks: eventFieldLinks('e1'),
            }),
        };
    }, [document, guest, store]);
    const index = document.sections.findIndex((item) => item.id === section.id);
    const current = document.sections[index];

    return (
        <FeedLook ctx={ctx} lang={locale} fontFaces="">
            {guest ? (
                <InvitationSection section={current} index={index} ctx={ctx} />
            ) : (
                <FeedEditBlock
                    section={current}
                    name={current.name}
                    controls={feedBlockControls(document.sections, current, { rsvpMoves: true })}
                    hasSettings
                    actions={ACTIONS}
                    heightHandle={<FeedSectionHeightHandle section={current} edit={store.getState().edit} />}
                >
                    <FeedEditInvitationSection section={current} index={index} ctx={ctx} />
                </FeedEditBlock>
            )}
            {/* The next block */}
            <div className="h-24 bg-white/60" />
        </FeedLook>
    );
}

const onPage = (section: Section, size: { minHeight?: number; paddingY?: number } = {}): Section => ({
    ...section,
    style: { ...section.style, ...FEED_BLOCK_FALLBACK_STYLE, ...size },
});
const dressCode = storySection('dressCode');
const automatic = onPage(dressCode);
const taller = onPage(dressCode, { minHeight: 420, paddingY: 120 });
const photo = { ...storySection('photo'), style: { ...storySection('photo').style, minHeight: 260 } } as Section;
// A block ending in a spacer (KAN-336), with the least room below it: the spacer's own bar and ✕ sit inside it, clear
// of the block's bar on the edge.
const withSpacer = onPage({ ...dressCode, elements: [...dressCode.elements, { id: 'story-spacer', kind: 'spacer', height: 40 }] }, { paddingY: 20 });

// The height bar of the feed editor's Save my date blocks. Also shows the saved height as guests see it.
const meta = {
    title: 'Feed/Edit/FeedSectionHeight',
    component: HeightStory,
    args: { section: automatic },
    parameters: { layout: 'fullscreen' },
    decorators: [
        (Story) => (
            <div className="mx-auto max-w-2xl bg-[#f4efe9] pb-6">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof HeightStory>;

export default meta;
type Story = StoryObj<typeof meta>;

// A block at its own height: the bar sits on its bottom edge, on the right.
export const AutomaticHeight: Story = { tags: ['visual-mobile-only'] };
// A block the host made taller: the extra space is split above and below its text.
export const SavedHeight: Story = { args: { section: taller }, tags: ['visual-mobile-only'] };
export const SavedHeightDesktop: Story = { args: { section: taller }, tags: ['visual-desktop-only'] };
// The same block as guests see it: as tall as the host made it, less the room for the tools.
export const SavedHeightAsGuest: Story = { args: { section: taller, guest: true }, tags: ['visual-mobile-only'] };
// A photo block keeps its photo's height while editing; the tools room sits above it.
export const Photo: Story = { args: { section: photo }, tags: ['visual-mobile-only'] };
// A block with a spacer at its end keeps its own height bar; the spacer has its bar too.
export const WithSpacer: Story = {
    args: { section: withSpacer },
    tags: ['visual-mobile-only'],
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor.handles;
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('slider', { name: copy.sectionHeight })).toBeInTheDocument();
        await expect(canvas.getByRole('slider', { name: copy.spacerHeight })).toBeInTheDocument();
    },
};
// The arrow keys change the height, and Home resets it. Its end state depends on measured fonts: not captured.
export const Keyboard: Story = {
    tags: ['visual-skip'],
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor.handles;
        const bar = within(canvasElement).getByRole('slider', { name: copy.sectionHeight });
        // The block grows a little when its fonts arrive, so the height it starts from is read after they have and the bar
        // has measured it again. Read before that, the steps looked short.
        await waitFor(() => expect(canvasElement.ownerDocument.fonts.status).toBe('loaded'));
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        await waitFor(() => expect(Number(bar.getAttribute('aria-valuenow'))).toBeGreaterThan(0));
        const before = Number(bar.getAttribute('aria-valuenow'));
        bar.focus();
        await userEvent.keyboard('{Shift>}{ArrowUp}{ArrowUp}{/Shift}');
        await waitFor(() => expect(Number(bar.getAttribute('aria-valuenow'))).toBe(before + 20));
        await userEvent.keyboard('{Home}');
        await waitFor(() => expect(Number(bar.getAttribute('aria-valuenow'))).toBe(before));
    },
};
