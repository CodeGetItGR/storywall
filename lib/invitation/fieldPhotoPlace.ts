import type { Draft } from 'immer';
import type { CSSProperties } from 'react';

import type { InvitationDocument } from '@/lib/invitation/document';
import { clampFrameZoom, clampPercent, type PhotoPosition } from '@/lib/invitation/photoFrameEdits';
import { photoField, type PhotoFieldSlot, photoPlaceName, type PhotoSize } from '@/lib/invitation/photoSlots';
import type { PhotoPlace } from '@/lib/invitation/sections';

// Where a section's own photo sits in its frame or shape (owner, 2027-01-01): saved beside the photo, so it follows the
// person when they move, and goes away with the photo. A photo never moved has none and looks as it always did.

// What the tools over such a photo need.
export type FieldPhoto = { slot: PhotoFieldSlot; src: string; place: PhotoPlace };

const MAX_PHOTO_SIDE = 20_000;

// A graduate's tile on the feed's top shows a photo from its very top.
export const TILE_START_Y = 0;

// Where a photo with no saved place is drawn: in the middle; a graduate's card shows more of the top, for the face.
// startY: where it is instead, as CSS counts it (a graduate's tile, or the band's older up-and-down position).
export function startPhotoPlace(path: string, startY?: number): PhotoPlace {
    const y = startY ?? (path.startsWith('graduates.') ? 20 : 50);
    return { imageX: 50, imageY: 100 - y, zoom: 1, imageWidth: 0, imageHeight: 0 };
}

// How CSS crops a photo that fills its box (object-fit: cover), the same as photoFrameGeometry in a theme's frame.
// Undefined for a photo never moved: the page's own rules crop it.
export function photoPlaceStyle(place: PhotoPlace | undefined): CSSProperties | undefined {
    if (!place) return undefined;
    // CSS counts from the side that shows; the saved place from the side the photo moved to.
    const objectPosition = `${100 - place.imageX}% ${100 - place.imageY}%`;
    return place.zoom > 1 ? { objectPosition, transform: `scale(${place.zoom})`, transformOrigin: objectPosition } : { objectPosition };
}

// Moves the photo, when it is still there. size: the photo's own, null until it is known.
export function setFieldPhotoPosition(draft: Draft<InvitationDocument>, slot: PhotoFieldSlot, position: PhotoPosition, size: PhotoSize | null) {
    changePlace(draft, slot, { imageX: clampPercent(position.imageX), imageY: clampPercent(position.imageY) }, size);
}

export function setFieldPhotoZoom(draft: Draft<InvitationDocument>, slot: PhotoFieldSlot, zoom: number, size: PhotoSize | null) {
    changePlace(draft, slot, { zoom: clampFrameZoom(zoom) }, size);
}

function changePlace(draft: Draft<InvitationDocument>, slot: PhotoFieldSlot, change: Partial<PhotoPlace>, size: PhotoSize | null) {
    const field = photoField(draft, slot.sectionId, slot.path);
    if (!field?.parent[field.name]) return;
    const name = photoPlaceName(field.name);
    const onTop = draft.sections.find((section) => section.id === slot.sectionId)?.type === 'feedCover';
    const startY = onTop ? TILE_START_Y : (field.parent.imageY as number | undefined);
    const now = (field.parent[name] as PhotoPlace | undefined) ?? startPhotoPlace(slot.path, startY);
    field.parent[name] = { ...now, ...(size && savedSize(size)), ...change };
}

// A size the format can't hold counts as unknown.
function savedSize({ width, height }: PhotoSize): Pick<PhotoPlace, 'imageWidth' | 'imageHeight'> {
    const fits = width > 0 && height > 0 && width <= MAX_PHOTO_SIDE && height <= MAX_PHOTO_SIDE;
    return fits ? { imageWidth: width, imageHeight: height } : { imageWidth: 0, imageHeight: 0 };
}
