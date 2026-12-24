import type { Draft } from 'immer';

import type { MediaResponseDto } from '@/lib/api/types';
import type { InvitationDocument } from '@/lib/invitation/document';
import { type PhotoFrameElement, resolveFrameArt } from '@/lib/invitation/photoFrame';
import { clampFrameZoom, type PhotoPosition } from '@/lib/invitation/photoFrameEdits';
import type { RenderContext } from '@/lib/invitation/render';
import type { CoverFramePhoto, InvitationSection } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import type { ThemeSwitchTarget } from '@/lib/invitation/themeSwitch';

// The theme's frame on the feed's cover (KAN-326 design 7, KAN-329): in Invitation mode a theme with photo frames draws
// its main frame in the banner's place, with the event's cover photo inside. The frame comes with the theme: a theme
// switch puts it on the cover block as its one photoFrame element (which frame, its size and animation). Where the
// photo sits in it is the cover's data.framePhoto, kept for one cover photo. The separate "Frame photo" section
// (KAN-292) is gone: the feed leaves a saved one out, and the next Save drops it.

// How the theme shows its main frame.
type ThemeFrame = Pick<PhotoFrameElement, 'frameId' | 'boxScale' | 'animation'>;

type ThemeFrameSource = Pick<ThemeSwitchTarget, 'document' | 'theme'>;

// The theme's main frame: the one in its framed photo section, else in its top, else its first; null without frames.
export function themeFrame({ document, theme }: ThemeFrameSource): ThemeFrame | null {
    const known = new Set(theme.frames.map((frame) => frame.id));
    const frames = document.sections.flatMap((section) =>
        section.elements.flatMap((element) => (element.kind === 'photoFrame' && known.has(element.frameId) ? [{ section, element }] : [])),
    );
    const main =
        frames.find(({ section }) => section.type === 'photoFrame') ??
        frames.find(({ section }) => section.type === 'feedCover') ??
        frames.find(({ section }) => section.type === 'top') ??
        frames[0];
    if (!main) {
        const first = theme.frames[0];
        return first ? { frameId: first.id, boxScale: 1, animation: 'none' } : null;
    }
    const { frameId, boxScale, animation } = main.element;
    return { frameId, boxScale, animation };
}

function isFramedPhoto(section: InvitationSection): boolean {
    return section.type === 'photoFrame';
}

// The layout without the old separate framed photo sections.
export function withoutFramedPhotos(document: InvitationDocument): InvitationDocument {
    return document.sections.some(isFramedPhoto)
        ? { ...document, sections: document.sections.filter((section) => !isFramedPhoto(section)) }
        : document;
}

// The theme's own sections for the switch to restyle after: its framed photo section is not one of the feed's.
export function themeFrameTemplate(source: ThemeFrameSource): InvitationSection[] {
    return source.document.sections.filter((section) => !isFramedPhoto(section));
}

// The id of the cover's frame element: the cover's own, and this.
export const COVER_FRAME_SUFFIX = '-frame';

function coverFrameElement(coverId: string, frame: ThemeFrame): PhotoFrameElement {
    return {
        id: `${coverId}${COVER_FRAME_SUFFIX}`,
        kind: 'photoFrame',
        frameId: frame.frameId,
        imageX: 50,
        imageY: 50,
        zoom: 1,
        boxScale: frame.boxScale,
        imageWidth: 0,
        imageHeight: 0,
        animation: frame.animation,
    };
}

// The layout on a theme: the theme's main frame on the cover (none on a theme without frames), and no framed photo
// sections. The photo's place in the frame stays.
export function withCoverFrame(layout: InvitationDocument, source: ThemeFrameSource | null): InvitationDocument {
    const frame = source ? themeFrame(source) : null;
    const sections = layout.sections.flatMap((section) => {
        if (isFramedPhoto(section)) return [];
        if (section.type !== 'feedCover') return [section];
        const others = section.elements.filter((element) => element.kind !== 'photoFrame');
        return [{ ...section, elements: frame ? [...others, coverFrameElement(section.id, frame)] : others } as InvitationSection];
    });
    return { ...layout, sections };
}

// A layout saved on a theme before its frame went on the cover (KAN-329) has none there: the cover gets the theme's
// main frame, as a switch to that theme would give it (the layout's old Frame photo section names it, when it has one).
// A cover with a frame, or a theme without frames, stays as it is.
export function withMissingCoverFrame(layout: InvitationDocument, theme: ThemeFrameSource['theme']): InvitationDocument {
    const cover = layout.sections.find((section) => section.type === 'feedCover');
    if (!cover || theme.frames.length === 0 || cover.elements.some((element) => element.kind === 'photoFrame')) return layout;
    return withCoverFrame(layout, { document: layout, theme });
}

// An admin added or removed one of the theme's frames (one theme editor): the cover shows a frame the theme has, its
// first when the cover's own is gone, or none. A recipe for the editor store.
export function keepCoverFrame(theme: Pick<ThemeDesign, 'frames'>, document: Draft<InvitationDocument>) {
    const known = new Set(theme.frames.map((frame) => frame.id));
    for (const cover of document.sections) {
        if (cover.type !== 'feedCover') continue;
        const held = cover.elements.find((element) => element.kind === 'photoFrame');
        if (held && known.has(held.frameId)) continue;
        cover.elements = cover.elements.filter((element) => element.kind !== 'photoFrame');
        const first = theme.frames[0];
        if (first) cover.elements.push(coverFrameElement(cover.id, { frameId: first.id, boxScale: 1, animation: 'none' }));
    }
}

// The frame the cover holds, when the theme on screen has its art.
export function coverFrame(cover: InvitationSection, ctx: RenderContext): PhotoFrameElement | null {
    if (cover.type !== 'feedCover') return null;
    const element = cover.elements.find((item): item is PhotoFrameElement => item.kind === 'photoFrame');
    return element && resolveFrameArt(element, ctx) ? element : null;
}

// The cover photo a frame draws: the event's, by its id and url.
export type CoverFrameMedia = Pick<MediaResponseDto, 'id' | 'mediaUrl' | 'width' | 'height'>;

// The photo's saved place in the frame, while it is for this cover photo; a new cover photo starts centred.
function savedPlace(cover: InvitationSection, coverMedia: CoverFrameMedia | null): CoverFramePhoto | null {
    if (cover.type !== 'feedCover' || !coverMedia) return null;
    const place = cover.data.framePhoto;
    return place && place.coverMediaId === coverMedia.id ? place : null;
}

// What PhotoFrame draws on the cover: the frame with the event's cover photo where the host left it, and the render
// context that resolves that photo. Without a cover photo, the empty frame.
export function coverFrameView(element: PhotoFrameElement, cover: InvitationSection, ctx: RenderContext, coverMedia: CoverFrameMedia | null) {
    const url = coverMedia?.mediaUrl ?? null;
    if (!coverMedia || !url) return { element, ctx };
    const place = savedPlace(cover, coverMedia);
    const drawn: PhotoFrameElement = {
        ...element,
        photo: { source: 'media', mediaId: coverMedia.id },
        imageX: place?.imageX ?? 50,
        imageY: place?.imageY ?? 50,
        zoom: place?.zoom ?? 1,
        imageWidth: place?.imageWidth ?? photoSide(coverMedia.width),
        imageHeight: place?.imageHeight ?? photoSide(coverMedia.height),
    };
    const media = (mediaId: string) => (mediaId === coverMedia.id ? url : ctx.media(mediaId));
    return { element: drawn, ctx: { ...ctx, media } };
}

type CoverDraft = Draft<InvitationDocument>;

const MAX_PHOTO_SIDE = 20_000;

function placeFor(draft: CoverDraft, coverId: string, coverMedia: CoverFrameMedia) {
    const cover = draft.sections.find((section) => section.id === coverId);
    if (cover?.type !== 'feedCover') return null;
    const kept = cover.data.framePhoto?.coverMediaId === coverMedia.id ? cover.data.framePhoto : undefined;
    return {
        cover,
        place: {
            coverMediaId: coverMedia.id,
            imageX: kept?.imageX ?? 50,
            imageY: kept?.imageY ?? 50,
            zoom: kept?.zoom ?? 1,
            imageWidth: kept?.imageWidth ?? photoSide(coverMedia.width),
            imageHeight: kept?.imageHeight ?? photoSide(coverMedia.height),
        },
    };
}

// A photo's side as the schema keeps it; 0 when unknown (the frame then fills without it).
function photoSide(value: number | null): number {
    return value && value > 0 && value <= MAX_PHOTO_SIDE ? value : 0;
}

const clampPercent = (value: number) => Math.min(100, Math.max(0, value));

// Moves the cover photo in the frame, for this cover photo.
export function setCoverFramePosition(draft: CoverDraft, coverId: string, coverMedia: CoverFrameMedia, position: PhotoPosition) {
    const found = placeFor(draft, coverId, coverMedia);
    if (!found) return;
    found.cover.data.framePhoto = { ...found.place, imageX: clampPercent(position.imageX), imageY: clampPercent(position.imageY) };
}

// Zooms the cover photo in the frame, for this cover photo.
export function setCoverFrameZoom(draft: CoverDraft, coverId: string, coverMedia: CoverFrameMedia, zoom: number) {
    const found = placeFor(draft, coverId, coverMedia);
    if (!found) return;
    found.cover.data.framePhoto = { ...found.place, zoom: clampFrameZoom(zoom) };
}
