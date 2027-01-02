import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useStore } from 'zustand';

import { ThemeDesignAside } from '@/components/admin/saveMyDate/themes/design/ThemeDesignAside';
import { useInvitationEditorStore } from '@/hooks/useInvitationEditorStore';
import { withMissingCoverFrame } from '@/lib/feedThemeFrame';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { PREVIEW_THEME } from '@/lib/saveMyDatePreview';
import { heldCard } from '@/lib/themeEditorSave';
import { themeFeedStart } from '@/lib/themeFeedSections';
import en from '@/messages/en.json';

vi.mock('@/hooks/useInvitationTypographyPresets', () => ({ useInvitationTypographyPresets: () => ({ data: [] }) }));

const words = en.AdminPage.invitationThemes;
const labels = en.InvitationEditor;
const image = { mediaId: 'new', url: 'https://cdn.test/new.png', width: 100, height: 100 };
const media = (id: string) => `https://cdn.test/${id}.png`;
const file = new File(['x'], 'card.png', { type: 'image/png' });

const frame = (id: string, name: string) => ({
    id,
    name,
    art: { mediaId: `${id}-art` },
    mask: { mediaId: `${id}-mask` },
    width: 100,
    height: 100,
});
const DESIGN: ThemeDesign = {
    ...PREVIEW_THEME,
    art: { main: { image: { mediaId: 'art' }, scale: 1, animation: 'none' } },
    frames: [frame('oval', 'Oval'), frame('arch', 'Arch')] as unknown as ThemeDesign['frames'],
};

type SetupOptions = { isDesktop?: boolean; previewing?: boolean; open?: boolean; upload?: () => Promise<typeof image> };

function setup({ isDesktop = true, previewing = false, open = false, upload = async () => image }: SetupOptions = {}) {
    let store!: InvitationEditorStore;
    const remember = vi.fn();
    const document = withMissingCoverFrame(themeFeedStart('WEDDING'), DESIGN);
    const stored = { color: null, imageId: null };

    function Harness() {
        const editor = useInvitationEditorStore(document, 'garden', DESIGN, { imageId: null });
        const held = useStore(editor.store, (state) => state.held);
        store = editor.store;
        return (
            <ThemeDesignAside
                name="Garden"
                status="DRAFT"
                session={{ store: editor.store, document: editor.document, theme: editor.theme! }}
                content={{ design: editor.theme!, share: editor.share!, card: heldCard(held, stored) }}
                eventType="WEDDING"
                media={media}
                uploadImage={upload}
                remember={remember}
                isDesktop={isDesktop}
                previewing={previewing}
                open={open}
                onClose={vi.fn()}
            />
        );
    }
    render(
        <QueryClientProvider client={new QueryClient()}>
            <NextIntlClientProvider locale="en" messages={en}>
                <Harness />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    return { store: () => store.getState(), remember };
}

const openTab = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

afterEach(cleanup);

describe('the theme design panel', () => {
    it("names the theme and its status, and opens on the theme's style", () => {
        setup();
        expect(screen.getByRole('complementary', { name: words.design.open })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Garden' })).toBeInTheDocument();
        expect(screen.getByText(words.status.DRAFT)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: words.design.tabs.style })).toHaveAttribute('aria-pressed', 'true');
    });

    it('changes the style', () => {
        const { store } = setup();
        fireEvent.change(screen.getByRole('combobox', { name: labels.themeStyle.photoShape }), { target: { value: 'oval' } });
        expect(store().theme?.photoShape).toBe('oval');
    });

    it('sizes an illustration the theme has, and only those', () => {
        const { store } = setup();
        openTab(words.design.tabs.images);
        openTab(labels.assets.tabs.illustrations);
        const sizes = screen.getAllByRole('slider');
        expect(sizes).toHaveLength(1);
        expect(sizes[0]).toHaveAttribute('aria-valuetext', '100%');
        fireEvent.change(sizes[0], { target: { value: '150' } });
        expect(store().theme?.art.main?.scale).toBe(1.5);
    });

    it("picks which of the theme's frames the cover shows, and its effect", () => {
        const { store } = setup();
        openTab(words.design.tabs.images);
        openTab(labels.assets.tabs.frames);
        fireEvent.change(screen.getByRole('combobox', { name: labels.photos.frame }), { target: { value: 'arch' } });
        fireEvent.change(screen.getByRole('combobox', { name: labels.photos.frameEffect }), { target: { value: 'float' } });
        const cover = store().document.sections.find((section) => section.type === 'feedCover');
        expect(cover?.elements).toEqual([expect.objectContaining({ kind: 'photoFrame', frameId: 'arch', animation: 'float' })]);
    });

    it('uploads the card image, held until Save', async () => {
        const { store, remember } = setup();
        openTab(words.design.tabs.card);
        fireEvent.change(screen.getByLabelText(labels.assets.upload), { target: { files: [file] } });
        expect(await screen.findByRole('img', { name: words.design.cardImage })).toHaveAttribute('src', 'https://cdn.test/new.png');
        expect(remember).toHaveBeenCalledWith(image);
        expect(store().held.card).toEqual({ color: null, imageId: 'new' });
    });

    it("says when the card image didn't upload, and changes nothing", async () => {
        const { store } = setup({ upload: () => Promise.reject(new Error('offline')) });
        openTab(words.design.tabs.card);
        fireEvent.change(screen.getByLabelText(labels.assets.upload), { target: { files: [file] } });
        expect(await screen.findByRole('alert')).toHaveTextContent(labels.assets.uploadFailed);
        expect(store().held).toEqual({});
    });

    it('undoes back through the tabs in order', async () => {
        const { store } = setup();
        fireEvent.change(screen.getByRole('combobox', { name: labels.themeStyle.photoShape }), { target: { value: 'oval' } });
        openTab(words.design.tabs.card);
        fireEvent.change(screen.getByLabelText(labels.assets.upload), { target: { files: [file] } });
        await screen.findByRole('img', { name: words.design.cardImage });
        act(() => store().undo());
        await waitFor(() => expect(screen.queryByRole('img', { name: words.design.cardImage })).not.toBeInTheDocument());
        expect(store().theme?.photoShape).toBe('oval');
        act(() => store().undo());
        expect(store().theme?.photoShape).toBe(DESIGN.photoShape);
    });

    it('makes way for the preview', () => {
        setup({ previewing: true });
        expect(screen.queryByRole('heading', { name: 'Garden' })).not.toBeInTheDocument();
    });

    it('is a sheet on a phone, opened by its button', () => {
        setup({ isDesktop: false });
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        cleanup();
        setup({ isDesktop: false, open: true });
        expect(screen.getByRole('dialog', { name: words.design.open })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Garden' })).toBeInTheDocument();
    });
});
