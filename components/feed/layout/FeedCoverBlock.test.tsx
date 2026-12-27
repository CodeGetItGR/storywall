import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storyEvent, storyPhotos } from '@/.storybook/fixtures';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { DefaultLookContext } from '@/hooks/useDefaultLookContext';
import { type FeedCoverFrame, FeedCoverFrameContext } from '@/hooks/useFeedCoverFrameContext';
import { DEFAULT_LOOKS } from '@/lib/defaultLook';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { coverFrame, withCoverFrame } from '@/lib/feedThemeFrame';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import type { Graduate, InvitationSection } from '@/lib/invitation/sections';
import { coverPhotoSettingsHref } from '@/lib/manageSectionTargets';
import en from '@/messages/en.json';

vi.mock('@/hooks/useFeedCoverBlock', () => ({
    useFeedCoverBlock: () => ({ pageLoaded: false, onIllustrationError: vi.fn(), giftHref: '/gifts', giftName: 'Gifts' }),
}));
vi.mock('@/components/common/ProtectedImage', () => ({
    // eslint-disable-next-line @next/next/no-img-element -- a stand-in for the photo
    ProtectedImage: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

function renderCover(props: Partial<ComponentProps<typeof FeedCoverBlock>> = {}) {
    render(
        <QueryClientProvider client={new QueryClient()}>
            <NextIntlClientProvider locale="en" messages={en}>
                <FeedCoverBlock event={storyEvent()} isHost wishlist={false} {...props} />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

const TOP_ART = { src: '/art.webp', scale: 1.2, animation: 'none' as const };
const artAlt = en.InvitationRenderer.mainArtAlt;
const WALL_ART = { presetKey: 'x', backgroundColor: '#FFFFFF', illustrationUrl: '/a.webp', titleColor: null, headingFont: null };

const addPhoto = () => screen.queryByRole('link', { name: en.FeedPage.addCoverPhoto });
const session = (key: 'mainSession' | 'secondarySession') => screen.queryByRole('link', { name: en.FeedPage[key] });

afterEach(cleanup);

describe('FeedCoverBlock Add cover photo', () => {
    it('sits in the corner', () => {
        renderCover();
        expect(addPhoto()).toHaveClass('absolute', 'top-4', 'left-4');
    });

    it.each([
        ['with a cover photo', { event: storyEvent({ coverMedia: storyPhotos[0] }) }],
        [
            'on a theme with art',
            {
                event: storyEvent({
                    theme: { presetKey: 'x', backgroundColor: '#FFFFFF', illustrationUrl: '/a.webp', titleColor: null, headingFont: null },
                }),
            },
        ],
        ['to a guest', { isHost: false }],
    ])('is not offered %s', (_, props) => {
        renderCover(props);
        expect(addPhoto()).toBeNull();
    });
});

describe("FeedCoverBlock with a theme's top illustration", () => {
    it('draws it with the title and the buttons, and offers no cover photo', () => {
        renderCover({ topArt: TOP_ART });
        expect(screen.getByRole('img', { name: artAlt })).toHaveAttribute('src', '/art.webp');
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(storyEvent().title);
        expect(session('mainSession')).toBeTruthy();
        expect(addPhoto()).toBeNull();
    });

    it('wins over the wall theme\'s illustration', () => {
        renderCover({ topArt: TOP_ART, event: storyEvent({ theme: WALL_ART }) });
        expect(screen.getByRole('img', { name: artAlt })).toBeTruthy();
    });

    it('gives way to a cover photo', () => {
        renderCover({ topArt: TOP_ART, event: storyEvent({ coverMedia: storyPhotos[0] }) });
        expect(screen.queryByRole('img', { name: artAlt })).toBeNull();
    });

    it('draws no buttons while editing', () => {
        renderCover({ topArt: TOP_ART, editing: true });
        expect(screen.getByRole('img', { name: artAlt })).toBeTruthy();
        expect(screen.queryAllByRole('link')).toEqual([]);
    });
});

describe('FeedCoverBlock while editing', () => {
    it('draws no buttons: no photo, session or gift', () => {
        renderCover({ editing: true });
        expect(screen.queryAllByRole('link')).toEqual([]);
        expect(screen.queryAllByRole('button')).toEqual([]);
    });

    it('draws them all outside edit mode', () => {
        renderCover();
        expect(addPhoto()).toBeTruthy();
        expect(session('mainSession')).toBeTruthy();
        expect(session('secondarySession')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Gifts' })).toBeTruthy();
    });
});

describe('FeedCoverBlock on the invitation', () => {
    it("leaves out the place and gift buttons, and keeps the host's Add cover photo", () => {
        renderCover({ buttons: false });
        expect(session('mainSession')).toBeNull();
        expect(session('secondarySession')).toBeNull();
        expect(screen.queryByRole('link', { name: 'Gifts' })).toBeNull();
        expect(addPhoto()).toBeTruthy();
    });
});

describe('FeedCoverBlock on a Graduation event (KAN-306)', () => {
    const graduation = storyEvent({ eventType: 'GRADUATION' });
    const graduatesCtx = buildRenderContext(defaultFeedLayout(), wallThemeDesign(null), (mediaId) => `https://media.example/${mediaId}.webp`);
    const graduates: Graduate[] = [
        { id: 'g1', name: 'Μαρία Παπαδοπούλου', degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ', photo: { source: 'media', mediaId: 'm-1' } },
        { id: 'g2', name: 'Νίκος', degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ' },
    ];
    const banner = () => document.querySelector('.graduates-top') === null;
    const addGraduate = () => screen.queryByRole('button', { name: en.InvitationEditor.sectionSettings.addGraduate });

    it("draws the graduates in the banner's place with the title, and no buttons on the photos", () => {
        renderCover({ event: graduation, graduates, graduatesCtx });
        expect(document.querySelectorAll('[data-graduate-tile]')).toHaveLength(2);
        expect(screen.getByRole('img', { name: 'Μαρία Παπαδοπούλου' })).toHaveAttribute('src', 'https://media.example/m-1.webp');
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(graduation.title);
        expect(screen.queryAllByRole('link')).toEqual([]);
        expect(addPhoto()).toBeNull();
    });

    it('wraps each photo in the photo tool', () => {
        const graduatePhotoTool = vi.fn((graduate: Graduate, photo: ReactNode) => <div data-testid={`tool-${graduate.id}`}>{photo}</div>);
        renderCover({ event: graduation, graduates, graduatesCtx, editing: true, graduatePhotoTool });
        expect(screen.getByTestId('tool-g1')).toBeTruthy();
        expect(screen.getByTestId('tool-g2')).toBeTruthy();
    });

    it('offers the host the first graduate in place of the banner', () => {
        const onAddGraduate = vi.fn();
        renderCover({ event: graduation, graduates: [], graduatesCtx, onAddGraduate });
        fireEvent.click(addGraduate()!);
        expect(onAddGraduate).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(graduation.title);
        expect(addPhoto()).toBeNull();
    });

    it('shows a guest the banner until there is a graduate', () => {
        renderCover({ event: graduation, isHost: false, graduates: [], graduatesCtx });
        expect(banner()).toBe(true);
        expect(addGraduate()).toBeNull();
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(graduation.title);
    });

    it('keeps the banner on other event types', () => {
        const onAddGraduate = vi.fn();
        renderCover({ event: storyEvent({ eventType: 'WEDDING' }), graduates, graduatesCtx, onAddGraduate });
        expect(banner()).toBe(true);
        expect(addGraduate()).toBeNull();
        expect(addPhoto()).toBeTruthy();
    });
});

describe('FeedCoverBlock with the default look (KAN-346)', () => {
    const view = () => screen.queryByRole('img', { name: en.InvitationRenderer.defaultLookAlt.graduation });
    const graduation = storyEvent({ eventType: 'GRADUATION' });
    const graduatesCtx = buildRenderContext(defaultFeedLayout(), wallThemeDesign(null), () => undefined);

    function renderLook(props: Partial<ComponentProps<typeof FeedCoverBlock>> = {}) {
        render(
            <QueryClientProvider client={new QueryClient()}>
                <NextIntlClientProvider locale="en" messages={en}>
                    <DefaultLookContext.Provider value={DEFAULT_LOOKS.graduation}>
                        <FeedCoverBlock event={graduation} isHost wishlist={false} buttons={false} {...props} />
                    </DefaultLookContext.Provider>
                </NextIntlClientProvider>
            </QueryClientProvider>,
        );
    }

    it("draws the arch in the banner's place, with the host's camera and no gift button", () => {
        renderLook();
        expect(view()).toBeTruthy();
        expect(addPhoto()).toHaveAttribute('href', coverPhotoSettingsHref(graduation.id));
        expect(screen.queryByRole('link', { name: 'Gifts' })).toBeNull();
    });

    it('gives a guest, and the host in edit mode, the view alone', () => {
        renderLook({ isHost: false });
        expect(addPhoto()).toBeNull();
        cleanup();
        renderLook({ editing: true });
        expect(view()).toBeTruthy();
        expect(screen.queryAllByRole('link')).toEqual([]);
    });

    it('keeps the graduates on top, and offers the first one in the arch', () => {
        const onAddGraduate = vi.fn();
        renderLook({ onAddGraduate, graduatesCtx });
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sectionSettings.addGraduate }));
        expect(onAddGraduate).toHaveBeenCalledOnce();
        expect(view()).toBeTruthy();
        cleanup();
        renderLook({ graduates: [{ id: 'g1', name: 'Μαρία', degree: '', university: '' }], graduatesCtx });
        expect(view()).toBeNull();
        expect(document.querySelector('.graduates-top')).not.toBeNull();
    });
});

describe("FeedCoverBlock with the theme's frame (KAN-329)", () => {
    const layout = withCoverFrame(defaultFeedLayout(), { document: { ...defaultFeedLayout(), themeId: 'rose' }, theme: SAMPLE_THEME });
    const cover = layout.sections.find((section) => section.type === 'feedCover') as InvitationSection;
    const ctx = buildRenderContext(layout, SAMPLE_THEME, (mediaId) => `https://media.example/${mediaId}.webp`);
    const guest: FeedCoverFrame = { element: coverFrame(cover, ctx)!, cover, ctx };
    const withPhoto = storyEvent({ coverMedia: storyPhotos[0] });
    const frameArt = () => screen.queryByRole('img', { name: SAMPLE_THEME.frames[0].name });
    const cameraLink = () => screen.queryByRole('link', { name: en.InvitationEditor.photos.upload });

    function renderFramed(frame: FeedCoverFrame, props: Partial<ComponentProps<typeof FeedCoverBlock>> = {}) {
        render(
            <QueryClientProvider client={new QueryClient()}>
                <NextIntlClientProvider locale="en" messages={en}>
                    <FeedCoverFrameContext.Provider value={frame}>
                        <FeedCoverBlock event={storyEvent()} isHost wishlist={false} {...props} />
                    </FeedCoverFrameContext.Provider>
                </NextIntlClientProvider>
            </QueryClientProvider>,
        );
    }

    it("draws the cover photo in the frame, in the banner's place, with the title under it", () => {
        renderFramed(guest, { event: withPhoto, isHost: false });
        expect(frameArt()).toBeTruthy();
        expect(document.querySelector('.photo-frame-svg image[mask]')).toHaveAttribute('href', storyPhotos[0].mediaUrl);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(withPhoto.title);
        expect(session('mainSession')).toBeTruthy();
    });

    it('shows guests the empty frame while the event has no cover photo, with no camera', () => {
        renderFramed(guest, { isHost: false });
        expect(frameArt()).toBeTruthy();
        expect(document.querySelector('.photo-frame-svg')).toBeNull();
        expect(cameraLink()).toBeNull();
        expect(addPhoto()).toBeNull();
    });

    it("shows the host the empty frame outside edit mode, whose camera opens the cover photo's setting", () => {
        renderFramed(guest);
        expect(frameArt()).toBeTruthy();
        expect(cameraLink()).toHaveAttribute('href', coverPhotoSettingsHref(storyEvent().id));
        expect(addPhoto()).toBeNull();
    });

    it("gives way to the theme's top illustration until the event has a cover photo", () => {
        renderFramed(guest, { isHost: false, topArt: TOP_ART });
        expect(frameArt()).toBeNull();
        expect(screen.getByRole('img', { name: artAlt })).toBeTruthy();
    });

    it('draws over the top illustration once the event has a cover photo', () => {
        renderFramed(guest, { isHost: false, topArt: TOP_ART, event: withPhoto });
        expect(frameArt()).toBeTruthy();
    });

    it('gives the host no camera outside edit mode once the event has a cover photo', () => {
        renderFramed(guest, { event: withPhoto });
        expect(frameArt()).toBeTruthy();
        expect(cameraLink()).toBeNull();
    });

    it('shows the host the empty frame in edit mode, whose camera adds the cover photo', () => {
        const onAddPhoto = vi.fn();
        const edit = createInvitationEditorStore(layout).getState().edit;
        renderFramed({ ...guest, tools: { edit, onAddPhoto } }, { editing: true });
        expect(frameArt()).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.photos.upload }));
        expect(onAddPhoto).toHaveBeenCalledTimes(1);
        expect(addPhoto()).toBeNull();
    });

    it('gives way to the graduates', () => {
        const graduation = storyEvent({ eventType: 'GRADUATION', coverMedia: storyPhotos[0] });
        const graduates: Graduate[] = [{ id: 'g1', name: 'Μαρία', degree: '', university: '' }];
        renderFramed(guest, { event: graduation, graduates, graduatesCtx: ctx });
        expect(frameArt()).toBeNull();
        expect(document.querySelector('.graduates-top')).not.toBeNull();
    });
});
