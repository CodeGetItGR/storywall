import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { graduatePhotoSlot } from '@/lib/feedGraduates';
import { defaultFeedLayout } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import {
    hasPhotoField,
    isPhotoField,
    photoFieldSlot,
    photoFrameSlot,
    photoSlotKey,
    removeFieldPhoto,
    setSlotPhoto,
} from '@/lib/invitation/photoSlots';
import { sampleDraftDocument } from '@/lib/invitation/sampleDraft';
import type { InvitationSection } from '@/lib/invitation/sections';

const PHOTO = { source: 'media', mediaId: 'img-9' } as const;
const SIZE = { width: 1200, height: 800 };

function sectionOf<T extends InvitationSection['type']>(document: InvitationDocument, type: T) {
    return document.sections.find((section): section is Extract<InvitationSection, { type: T }> => section.type === type)!;
}

describe('photo slots', () => {
    it('knows which fields hold a photo', () => {
        expect(isPhotoField('baby', 'babyPhoto')).toBe(true);
        expect(isPhotoField('parentsPhoto', 'parentB.photo')).toBe(true);
        expect(isPhotoField('godparents', 'godparents.gp-1.photo')).toBe(true);
        expect(isPhotoField('weddingSponsors', 'sponsors.sp-1.photo')).toBe(true);
        expect(isPhotoField('coupleProfiles', 'partnerA.photo')).toBe(true);
        expect(isPhotoField('photo', 'photo')).toBe(true);
        // A text, or a photo path of another section type.
        expect(isPhotoField('baby', 'babyName')).toBe(false);
        expect(isPhotoField('godparents', 'godparents.photo')).toBe(false);
        expect(isPhotoField('top', 'photo')).toBe(false);
    });

    it('knows which sections have a photo field to fill', () => {
        const document = sampleDraftDocument();
        expect(hasPhotoField(sectionOf(document, 'photo'))).toBe(true);
        expect(hasPhotoField(sectionOf(document, 'parentsPhoto'))).toBe(true);
        expect(hasPhotoField(sectionOf(document, 'godparents'))).toBe(true);
        expect(hasPhotoField(sectionOf(document, 'invitation'))).toBe(false);
        // A list with no one in it has no photo field yet.
        const godparents = sectionOf(document, 'godparents');
        expect(hasPhotoField({ ...godparents, data: { ...godparents.data, godparents: [] } })).toBe(false);
    });

    it('gives each slot its own key', () => {
        expect(photoSlotKey(photoFieldSlot('s-1', 'parentA.photo'))).toBe('field:s-1:parentA.photo');
        expect(photoSlotKey(photoFrameSlot('el-1'))).toBe('frame:el-1');
    });

    it("takes a person's photo out of its field, and leaves everything else", () => {
        const document = sampleDraftDocument();
        const couple = sectionOf(document, 'coupleProfiles');
        const filled = produce(document, setSlotPhoto(photoFieldSlot(couple.id, 'partnerA.photo'), PHOTO, SIZE));
        const next = produce(filled, removeFieldPhoto(couple.id, 'partnerA.photo'));
        const { photo: _gone, ...rest } = couple.data.partnerA;
        expect(sectionOf(next, 'coupleProfiles').data).toEqual({ ...couple.data, partnerA: rest });

        // A text field, an item that is gone and a section that is gone are left alone.
        expect(produce(document, removeFieldPhoto(couple.id, 'partnerA.name'))).toBe(document);
        expect(produce(document, removeFieldPhoto(sectionOf(document, 'godparents').id, 'godparents.gone.photo'))).toBe(document);
        expect(produce(document, removeFieldPhoto('gone', 'partnerA.photo'))).toBe(document);
    });

    it('puts a photo in a section field', () => {
        const document = sampleDraftDocument();
        const baby = sectionOf(document, 'baby');
        const parents = sectionOf(document, 'parentsPhoto');

        const next = produce(document, (draft) => {
            setSlotPhoto(photoFieldSlot(baby.id, 'babyPhoto'), PHOTO, SIZE)(draft);
            setSlotPhoto(photoFieldSlot(parents.id, 'parentB.photo'), PHOTO, SIZE)(draft);
        });

        expect(sectionOf(next, 'baby').data.babyPhoto).toEqual(PHOTO);
        expect(sectionOf(next, 'parentsPhoto').data.parentB.photo).toEqual(PHOTO);
        expect(sectionOf(next, 'parentsPhoto').data.parentA).toEqual(parents.data.parentA);
    });

    it('finds a list item by its id', () => {
        const document = sampleDraftDocument();
        const godparents = sectionOf(document, 'godparents');
        const second = godparents.data.godparents[1];

        const next = produce(document, setSlotPhoto(photoFieldSlot(godparents.id, `godparents.${second.id}.photo`), PHOTO, SIZE));

        const people = sectionOf(next, 'godparents').data.godparents;
        expect(people[1].photo).toEqual(PHOTO);
        expect(people[0]).toEqual(godparents.data.godparents[0]);
    });

    it('puts a photo in a frame with its size and keeps the crop', () => {
        const document = sampleDraftDocument();
        const frame = document.sections.flatMap((section) => section.elements).find((element) => element.kind === 'photoFrame')!;

        const next = produce(document, setSlotPhoto(photoFrameSlot(frame.id), PHOTO, SIZE));

        const saved = next.sections.flatMap((section) => section.elements).find((element) => element.id === frame.id);
        expect(saved).toMatchObject({ photo: PHOTO, imageWidth: 1200, imageHeight: 800, imageX: frame.kind === 'photoFrame' && frame.imageX });
    });

    it('leaves the document alone when the slot is gone', () => {
        const document = sampleDraftDocument();
        const baby = sectionOf(document, 'baby');

        expect(produce(document, setSlotPhoto(photoFieldSlot('gone', 'babyPhoto'), PHOTO, SIZE))).toBe(document);
        expect(produce(document, setSlotPhoto(photoFrameSlot('gone'), PHOTO, SIZE))).toBe(document);
        expect(produce(document, setSlotPhoto(photoFieldSlot(baby.id, 'babyName'), PHOTO, SIZE))).toBe(document);
        const godparents = sectionOf(document, 'godparents');
        expect(produce(document, setSlotPhoto(photoFieldSlot(godparents.id, 'godparents.gone.photo'), PHOTO, SIZE))).toBe(document);
    });

    it("puts a graduate's photo on the feed's cover, and takes it out again (KAN-306)", () => {
        const layout = defaultFeedLayout();
        const cover = sectionOf(layout, 'feedCover');
        const graduates = [
            { id: 'g1', name: 'Μαρία', degree: '', university: '' },
            { id: 'g2', name: 'Νίκος', degree: '', university: '' },
        ];
        const document = produce(layout, (draft) => {
            sectionOf(draft, 'feedCover').data.graduates = graduates;
        });
        const slot = graduatePhotoSlot(cover.id, 'g2');

        const filled = produce(document, setSlotPhoto(slot, PHOTO, SIZE));
        expect(sectionOf(filled, 'feedCover').data.graduates).toEqual([graduates[0], { ...graduates[1], photo: PHOTO }]);

        const emptied = produce(filled, removeFieldPhoto(slot.sectionId, slot.path));
        expect(sectionOf(emptied, 'feedCover').data.graduates).toEqual(graduates);
    });
});
