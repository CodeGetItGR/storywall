import { describe, expect, it } from 'vitest';

import { defaultFeedLayout } from '@/lib/feedLayout';
import { DRAFT_PHOTO_LIMIT, fitsUnpaidEvent, uploadedPhotoIds } from '@/lib/invitation/draftPhotos';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const media = (mediaId: string) => ({ source: 'media' as const, mediaId });
function documentWith(images: unknown[], visible = true) {
    const gallery = { ...(SAMPLE_SECTIONS.gallery as InvitationSection), id: 'g', visible } as InvitationSection;
    return { ...defaultFeedLayout(), sections: [{ ...gallery, elements: [], data: { ...gallery.data, images } } as InvitationSection] };
}
const ids = (count: number, prefix = 'img') => Array.from({ length: count }, (_, at) => `${prefix}-${at}`);
const NONE = new Set<string>();

describe('uploadedPhotoIds', () => {
    it("counts each uploaded photo once, hidden sections' too, and no event photo or theme image", () => {
        const images = [media('a'), media('a'), media('b'), media('img-theme'), { source: 'event', mediaId: 'e' }, { source: 'theme', assetId: 't' }];
        expect(uploadedPhotoIds(documentWith(images, false), new Set(['img-theme']))).toEqual(new Set(['a', 'b']));
    });
});

describe('fitsUnpaidEvent', () => {
    it(`allows up to ${DRAFT_PHOTO_LIMIT} photos`, () => {
        expect(fitsUnpaidEvent(new Set(ids(14)), new Set(ids(15)))).toBe(true);
        expect(fitsUnpaidEvent(new Set(ids(15)), new Set(ids(16)))).toBe(false);
    });

    it('lets a photo take the place of another at the limit', () => {
        expect(fitsUnpaidEvent(new Set(ids(15)), new Set([...ids(14), 'new']))).toBe(true);
    });

    it('lets an invitation already over the limit keep its number, not grow', () => {
        expect(fitsUnpaidEvent(new Set(ids(18)), new Set([...ids(17), 'new']))).toBe(true);
        expect(fitsUnpaidEvent(new Set(ids(18)), new Set(ids(19)))).toBe(false);
    });

    it('reads nothing from an empty invitation', () => {
        expect(uploadedPhotoIds(documentWith([]), NONE).size).toBe(0);
    });
});
