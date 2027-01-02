import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import {
    coverFrame,
    type CoverFrameMedia,
    coverFrameView,
    keepCoverFrame,
    setCoverFramePosition,
    setCoverFrameZoom,
    themeFrame,
    withMissingCoverFrame,
    withoutFramedPhotos,
} from '@/lib/feedThemeFrame';
import { planFeedThemeSwitch, planFeedWallSwitch } from '@/lib/feedThemes';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import type { PhotoFrameElement } from '@/lib/invitation/photoFrame';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';

const [OVAL] = SAMPLE_THEME.frames;
const PLAIN_THEME: ThemeDesign = { ...SAMPLE_THEME, frames: [] };
const ROUND_THEME: ThemeDesign = {
    ...SAMPLE_THEME,
    frames: [
        { ...OVAL, id: 'fr-round' },
        { ...OVAL, id: 'fr-heart' },
    ],
};
const PHOTO = { source: 'media', mediaId: 'mine' } as const;
const NO_IMAGES = new Set<string>();

const EMPTY_FRAME: PhotoFrameElement = {
    id: 'el-1',
    kind: 'photoFrame',
    frameId: '',
    imageX: 50,
    imageY: 50,
    zoom: 1,
    boxScale: 1,
    imageWidth: 0,
    imageHeight: 0,
    animation: 'none',
};

function holding(type: NewSectionType, frame: Partial<PhotoFrameElement>): InvitationSection {
    return { ...createSection(type, 'WEDDING'), elements: [{ ...EMPTY_FRAME, ...frame }] } as InvitationSection;
}

function source(theme: ThemeDesign, sections: InvitationSection[] = []) {
    return { document: { ...defaultFeedLayout(), themeId: 'rose', sections }, theme, imageIds: new Set<string>() };
}

function layout(...sections: InvitationSection[]): InvitationDocument {
    return { ...defaultFeedLayout(), sections: [...sections, ...defaultFeedLayout().sections] };
}

const framedPhotos = (document: InvitationDocument) => document.sections.filter((section) => section.type === 'photoFrame');
const switchTo = (current: InvitationDocument, theme: ThemeDesign, sections?: InvitationSection[]) =>
    planFeedThemeSwitch(current, source(theme, sections), NO_IMAGES);
const toWall = (current: InvitationDocument) => planFeedWallSwitch(current, wallThemeDesign(null), 'WEDDING', NO_IMAGES);

// The host's framed photo: the photo, moved and zoomed.
const filled = () => holding('photoFrame', { frameId: 'fr-oval', photo: PHOTO, imageX: 20, imageY: 70, zoom: 2, imageWidth: 800, imageHeight: 600 });

const coverOf = (document: InvitationDocument) => document.sections.find((section) => section.type === 'feedCover') as InvitationSection;
const coverFrames = (document: InvitationDocument) =>
    coverOf(document).elements.filter((element) => element.kind === 'photoFrame') as PhotoFrameElement[];
const ctx = (theme: ThemeDesign, media = (id: string): string | undefined => `/${id}`) => buildRenderContext(defaultFeedLayout(), theme, media);
const COVER_PHOTO = { id: 'cover-1', mediaUrl: 'https://cdn/cover.jpg', width: 1200, height: 800 };

describe('withMissingCoverFrame (layouts saved before KAN-329)', () => {
    it("gives the cover the theme's main frame, the one the layout's old Frame photo section held", () => {
        const old = layout(holding('photoFrame', { frameId: 'fr-heart', boxScale: 1.4, animation: 'fade-in' }));
        const read = withMissingCoverFrame(old, ROUND_THEME);
        expect(coverFrames(read)).toMatchObject([{ frameId: 'fr-heart', boxScale: 1.4, animation: 'fade-in' }]);
        expect(framedPhotos(read)).toEqual([]);
    });

    it("gives it the theme's first frame when the layout names none", () => {
        expect(coverFrames(withMissingCoverFrame(layout(), ROUND_THEME))).toMatchObject([{ frameId: 'fr-round', boxScale: 1, animation: 'none' }]);
    });

    it('leaves a cover that has a frame, and a theme without frames, as they are', () => {
        const framed = switchTo(layout(), ROUND_THEME, [holding('top', { frameId: 'fr-heart' })]);
        expect(withMissingCoverFrame(framed, ROUND_THEME)).toBe(framed);
        const plain = layout();
        expect(withMissingCoverFrame(plain, PLAIN_THEME)).toBe(plain);
    });
});

describe('themeFrame', () => {
    it('prefers the framed photo section, then the cover, then the top, then the first frame on the page', () => {
        const blank = holding('blank', { frameId: 'fr-heart' });
        const top = holding('top', { frameId: 'fr-round', boxScale: 0.8, animation: 'swing-soft' });
        const section = holding('photoFrame', { frameId: 'fr-heart', boxScale: 1.2 });
        const cover = { ...coverOf(defaultFeedLayout()), elements: [{ ...EMPTY_FRAME, frameId: 'fr-round', boxScale: 0.9 }] } as InvitationSection;
        expect(themeFrame(source(ROUND_THEME, [blank, top, section]))).toEqual({ frameId: 'fr-heart', boxScale: 1.2, animation: 'none' });
        expect(themeFrame(source(ROUND_THEME, [blank, top, cover]))?.boxScale).toBe(0.9);
        expect(themeFrame(source(ROUND_THEME, [blank, top]))).toEqual({ frameId: 'fr-round', boxScale: 0.8, animation: 'swing-soft' });
        expect(themeFrame(source(ROUND_THEME, [blank]))?.frameId).toBe('fr-heart');
    });

    it("skips a frame the theme doesn't have, and falls back to its first", () => {
        expect(themeFrame(source(ROUND_THEME, [holding('top', { frameId: 'gone' })]))?.frameId).toBe('fr-round');
        expect(themeFrame(source(ROUND_THEME, [holding('top', {})]))?.frameId).toBe('fr-round');
    });

    it('is null on a theme without frames', () => {
        expect(themeFrame(source(PLAIN_THEME, [holding('top', {})]))).toBeNull();
    });
});

// KAN-329: the frame goes on the banner, not into a "Frame photo" section.
describe('a switch to a theme with frames', () => {
    it("puts the theme's main frame on the cover, and adds no framed photo section", () => {
        const next = switchTo(defaultFeedLayout(), ROUND_THEME, [holding('top', { frameId: 'fr-heart', boxScale: 0.8, animation: 'swing-soft' })]);
        expect(framedPhotos(next)).toEqual([]);
        expect(coverFrames(next)).toHaveLength(1);
        expect(coverFrames(next)[0]).toMatchObject({ frameId: 'fr-heart', boxScale: 0.8, animation: 'swing-soft', imageX: 50, imageY: 50, zoom: 1 });
        expect(coverFrames(next)[0].photo).toBeUndefined();
        expect(next.sections.map((item) => item.type)).toEqual(['feedCover', 'feedDetails', 'feedRsvp']);
    });

    it('drops a framed photo section saved before, and keeps one frame on the cover across switches', () => {
        const once = switchTo(layout(filled()), ROUND_THEME);
        expect(framedPhotos(once)).toEqual([]);
        const twice = switchTo(once, SAMPLE_THEME);
        expect(coverFrames(twice)).toHaveLength(1);
        expect(coverFrames(twice)[0].frameId).toBe(OVAL.id);
    });

    it('keeps where the host put the cover photo in the frame', () => {
        const base = defaultFeedLayout();
        const framePhoto = { coverMediaId: 'cover-1', imageX: 20, imageY: 70, zoom: 2, imageWidth: 1200, imageHeight: 800 };
        const placed = {
            ...base,
            sections: base.sections.map((section) => (section.type === 'feedCover' ? { ...section, data: { framePhoto } } : section)),
        } as InvitationDocument;
        const next = switchTo(placed, ROUND_THEME);
        expect(coverOf(next).data).toMatchObject({ framePhoto });
    });
});

describe('a theme without frames', () => {
    it.each([
        ['a Save my date theme', (current: InvitationDocument) => switchTo(current, PLAIN_THEME)],
        ['the wall theme', toWall],
    ])('takes the frame off the cover: %s', (_, leave) => {
        const framed = switchTo(defaultFeedLayout(), ROUND_THEME);
        const away = leave(framed);
        expect(coverFrames(away)).toEqual([]);
        expect(framedPhotos(away)).toEqual([]);
    });
});

describe('withoutFramedPhotos', () => {
    it('leaves out saved framed photo sections, and returns the same layout without any', () => {
        expect(framedPhotos(withoutFramedPhotos(layout(filled())))).toEqual([]);
        const plain = defaultFeedLayout();
        expect(withoutFramedPhotos(plain)).toBe(plain);
    });
});

describe('coverFrame', () => {
    const framed = () => coverOf(switchTo(defaultFeedLayout(), SAMPLE_THEME));

    it("is the cover's frame while the theme has its art", () => {
        expect(coverFrame(framed(), ctx(SAMPLE_THEME))?.frameId).toBe(OVAL.id);
        expect(coverFrame(framed(), ctx(PLAIN_THEME))).toBeNull();
        expect(
            coverFrame(
                framed(),
                ctx(SAMPLE_THEME, () => undefined),
            ),
        ).toBeNull();
        expect(coverFrame(coverOf(defaultFeedLayout()), ctx(SAMPLE_THEME))).toBeNull();
    });
});

describe('coverFrameView', () => {
    const cover = () => coverOf(switchTo(defaultFeedLayout(), SAMPLE_THEME));

    it('draws the empty frame without a cover photo', () => {
        const element = coverFrames(switchTo(defaultFeedLayout(), SAMPLE_THEME))[0];
        const view = coverFrameView(element, cover(), ctx(SAMPLE_THEME), null);
        expect(view.element.photo).toBeUndefined();
    });

    it('draws the cover photo centred, resolving its url', () => {
        const section = cover();
        const element = section.elements[0] as PhotoFrameElement;
        const view = coverFrameView(element, section, ctx(SAMPLE_THEME), COVER_PHOTO);
        expect(view.element).toMatchObject({
            photo: { source: 'media', mediaId: 'cover-1' },
            imageX: 50,
            imageY: 50,
            zoom: 1,
            imageWidth: 1200,
            imageHeight: 800,
        });
        expect(view.ctx.media('cover-1')).toBe('https://cdn/cover.jpg');
        expect(view.ctx.media('other')).toBe('/other');
    });

    it('moves and zooms the photo for this cover photo, and a new cover photo starts centred', () => {
        const start = switchTo(defaultFeedLayout(), SAMPLE_THEME);
        const store = createInvitationEditorStore(start);
        const coverId = coverOf(start).id;
        store.getState().edit((draft) => setCoverFramePosition(draft, coverId, COVER_PHOTO, { imageX: 20, imageY: 130 }));
        store.getState().edit((draft) => setCoverFrameZoom(draft, coverId, COVER_PHOTO, 2));
        const section = coverOf(store.getState().document);
        const element = section.elements[0] as PhotoFrameElement;
        expect(section.data).toMatchObject({ framePhoto: { coverMediaId: 'cover-1', imageX: 20, imageY: 100, zoom: 2 } });
        expect(coverFrameView(element, section, ctx(SAMPLE_THEME), COVER_PHOTO).element).toMatchObject({ imageX: 20, imageY: 100, zoom: 2 });
        const other = { ...COVER_PHOTO, id: 'cover-2' };
        expect(coverFrameView(element, section, ctx(SAMPLE_THEME), other).element).toMatchObject({ imageX: 50, imageY: 50, zoom: 1 });
        store.getState().undo();
        expect(coverOf(store.getState().document).data).toMatchObject({ framePhoto: { zoom: 1, imageX: 20 } });
    });

    it("takes the photo's size once it is known, over a place kept without one", () => {
        const start = switchTo(defaultFeedLayout(), SAMPLE_THEME);
        const store = createInvitationEditorStore(start);
        const coverId = coverOf(start).id;
        const place = (media: CoverFrameMedia) =>
            store.getState().edit((draft) => setCoverFramePosition(draft, coverId, media, { imageX: 20, imageY: 50 }));
        place({ ...COVER_PHOTO, width: null, height: null });
        const section = coverOf(store.getState().document);
        const element = section.elements[0] as PhotoFrameElement;
        expect(coverFrameView(element, section, ctx(SAMPLE_THEME), COVER_PHOTO).element).toMatchObject({ imageWidth: 1200, imageHeight: 800 });
        place(COVER_PHOTO);
        expect(coverOf(store.getState().document).data).toMatchObject({ framePhoto: { imageWidth: 1200, imageHeight: 800 } });
    });
});

describe('keepCoverFrame', () => {
    const frame = (id: string) => ({ ...SAMPLE_THEME.frames[0], id });
    const cover = (document: InvitationDocument) => document.sections.find((section) => section.type === 'feedCover')?.elements;
    const keep = (frames: string[], document: InvitationDocument) =>
        produce(document, (draft) => keepCoverFrame({ frames: frames.map(frame) }, draft));

    it("puts the theme's first frame on the cover, keeps a known one and drops a removed one", () => {
        const first = keep(['a'], defaultFeedLayout());
        expect(cover(first)).toMatchObject([{ kind: 'photoFrame', frameId: 'a' }]);
        expect(keep(['b', 'a'], first)).toBe(first);
        expect(cover(keep(['b'], first))).toMatchObject([{ frameId: 'b' }]);
        expect(cover(keep([], first))).toEqual([]);
    });

    it('leaves an invitation without a feed cover alone', () => {
        expect(keep(['a'], SAMPLE_DOCUMENT)).toBe(SAMPLE_DOCUMENT);
    });
});
