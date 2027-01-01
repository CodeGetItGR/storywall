import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import type { InvitationDocument } from '@/lib/invitation/document';
import { invitationDocumentSchema } from '@/lib/invitation/document';
import { photoPlaceStyle, setFieldPhotoPosition, setFieldPhotoZoom, startPhotoPlace } from '@/lib/invitation/fieldPhotoPlace';
import { photoFieldSlot, removeFieldPhoto, setSlotPhoto } from '@/lib/invitation/photoSlots';
import { sampleDraftDocument } from '@/lib/invitation/sampleDraft';
import type { InvitationSection } from '@/lib/invitation/sections';

const SIZE = { width: 1200, height: 800 };
const PHOTO = { source: 'media', mediaId: 'img-9' } as const;

function sectionOf<T extends InvitationSection['type']>(document: InvitationDocument, type: T) {
    return document.sections.find((section): section is Extract<InvitationSection, { type: T }> => section.type === type)!;
}

// Every kind of single photo, filled.
function filled() {
    const document = sampleDraftDocument();
    const id = (type: InvitationSection['type']) => sectionOf(document, type).id;
    const godparent = sectionOf(document, 'godparents').data.godparents[0].id;
    const sponsor = sectionOf(document, 'weddingSponsors').data.sponsors[0].id;
    const slots = [
        photoFieldSlot(id('baby'), 'babyPhoto'),
        photoFieldSlot(id('parentsPhoto'), 'parentB.photo'),
        photoFieldSlot(id('godparents'), `godparents.${godparent}.photo`),
        photoFieldSlot(id('weddingSponsors'), `sponsors.${sponsor}.photo`),
        photoFieldSlot(id('coupleProfiles'), 'partnerA.photo'),
        photoFieldSlot(id('photo'), 'photo'),
    ];
    return { slots, document: produce(document, (draft) => slots.forEach((slot) => setSlotPhoto(slot, PHOTO, SIZE)(draft))) };
}

describe('where a photo starts', () => {
    it('is the middle, but a graduate shows more of the top and the band stays where it was', () => {
        expect(startPhotoPlace('partnerA.photo')).toMatchObject({ imageX: 50, imageY: 50, zoom: 1 });
        expect(startPhotoPlace('graduates.g1.photo')).toMatchObject({ imageX: 50, imageY: 80, zoom: 1 });
        expect(startPhotoPlace('photo', 30)).toMatchObject({ imageX: 50, imageY: 70, zoom: 1 });
    });
});

describe('moving and zooming a photo', () => {
    it('keeps its place beside every kind of single photo, in the saved format', () => {
        const { slots, document } = filled();
        const next = produce(document, (draft) => {
            for (const slot of slots) {
                setFieldPhotoPosition(draft, slot, { imageX: 20, imageY: 130 }, SIZE);
                setFieldPhotoZoom(draft, slot, 9, SIZE);
            }
        });
        const place = { imageX: 20, imageY: 100, zoom: 3, imageWidth: 1200, imageHeight: 800 };
        expect(sectionOf(next, 'baby').data.babyPhotoPlace).toEqual(place);
        expect(sectionOf(next, 'parentsPhoto').data.parentB.photoPlace).toEqual(place);
        expect(sectionOf(next, 'parentsPhoto').data.parentA).toEqual(sectionOf(document, 'parentsPhoto').data.parentA);
        expect(sectionOf(next, 'godparents').data.godparents[0].photoPlace).toEqual(place);
        expect(sectionOf(next, 'weddingSponsors').data.sponsors[0].photoPlace).toEqual(place);
        expect(sectionOf(next, 'coupleProfiles').data.partnerA.photoPlace).toEqual(place);
        expect(sectionOf(next, 'photo').data.photoPlace).toEqual(place);
        expect(invitationDocumentSchema.safeParse(next).success).toBe(true);
    });

    it('zooms the band from where its old position put it', () => {
        const { document } = filled();
        const band = sectionOf(document, 'photo');
        const next = produce(document, (draft) => setFieldPhotoZoom(draft, photoFieldSlot(band.id, 'photo'), 2, SIZE));
        expect(sectionOf(next, 'photo').data.photoPlace).toMatchObject({ imageX: 50, imageY: 100 - band.data.imageY, zoom: 2 });
    });

    it('keeps the size it knows when the photo is not measured yet, and none for one too large to save', () => {
        const { slots, document } = filled();
        const moved = produce(document, (draft) => setFieldPhotoZoom(draft, slots[0], 2, SIZE));
        const again = produce(moved, (draft) => setFieldPhotoZoom(draft, slots[0], 1.5, null));
        expect(sectionOf(again, 'baby').data.babyPhotoPlace).toMatchObject({ zoom: 1.5, imageWidth: 1200, imageHeight: 800 });
        const huge = produce(document, (draft) => setFieldPhotoZoom(draft, slots[0], 2, { width: 30_000, height: 10 }));
        expect(sectionOf(huge, 'baby').data.babyPhotoPlace).toMatchObject({ imageWidth: 0, imageHeight: 0 });
    });

    it('goes back to the start with a new photo, and goes away with a deleted one', () => {
        const { slots, document } = filled();
        for (const slot of slots) {
            const moved = produce(document, (draft) => setFieldPhotoZoom(draft, slot, 2, SIZE));
            expect(moved).not.toEqual(document);
            expect(produce(moved, setSlotPhoto(slot, PHOTO, SIZE))).toEqual(document);
            expect(produce(moved, removeFieldPhoto(slot.sectionId, slot.path))).toEqual(
                produce(document, removeFieldPhoto(slot.sectionId, slot.path)),
            );
        }
    });

    it('leaves the document alone when there is no photo to move', () => {
        const { slots, document } = filled();
        const empty = produce(document, removeFieldPhoto(slots[0].sectionId, slots[0].path));
        expect(produce(empty, (draft) => setFieldPhotoZoom(draft, slots[0], 2, SIZE))).toBe(empty);
        expect(produce(document, (draft) => setFieldPhotoZoom(draft, photoFieldSlot('gone', 'photo'), 2, SIZE))).toBe(document);
    });
});

describe('photoPlaceStyle', () => {
    it('leaves a photo that was never moved to the page', () => {
        expect(photoPlaceStyle(undefined)).toBeUndefined();
    });

    it('crops as the theme frames do: a photo moved right shows its left side', () => {
        expect(photoPlaceStyle({ imageX: 100, imageY: 20, zoom: 1, imageWidth: 0, imageHeight: 0 })).toEqual({ objectPosition: '0% 80%' });
        expect(photoPlaceStyle({ imageX: 30, imageY: 50, zoom: 2, imageWidth: 0, imageHeight: 0 })).toEqual({
            objectPosition: '70% 50%',
            transform: 'scale(2)',
            transformOrigin: '70% 50%',
        });
    });
});
