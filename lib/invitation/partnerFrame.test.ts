import { describe, expect, it } from 'vitest';

import { framedPerson, framesPeople, partnerFrameElement } from '@/lib/invitation/partnerFrame';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';

const plain = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, (mediaId) => `/${mediaId}.png`);
const themed: RenderContext = { ...plain, themeLook: { autoSlots: new Map(), slotText: {} } };

const couple = (frameId?: string) => {
    const { data } = SAMPLE_SECTIONS.coupleProfiles;
    const partnerA = frameId ? { ...data.partnerA, frame: { frameId, boxScale: 0.8, animation: 'none' as const } } : data.partnerA;
    return { ...SAMPLE_SECTIONS.coupleProfiles, data: { ...data, partnerA } } as Parameters<typeof partnerFrameElement>[0];
};

describe('partnerFrameElement', () => {
    it("puts the partner's photo in the theme's frame", () => {
        const section = couple('fr-oval');
        expect(partnerFrameElement(section, 'partnerA', themed)).toMatchObject({
            kind: 'photoFrame',
            frameId: 'fr-oval',
            boxScale: 0.8,
            photo: framedPerson(section, 'partnerA').photo,
        });
        expect(framesPeople(section, themed)).toBe(true);
    });

    it('draws the photo where the host moved it, and in the middle until then', () => {
        const section = couple('fr-oval');
        expect(partnerFrameElement(section, 'partnerA', themed)).toMatchObject({ imageX: 50, imageY: 50, zoom: 1, imageWidth: 0, imageHeight: 0 });
        const place = { imageX: 20, imageY: 90, zoom: 1.6, imageWidth: 800, imageHeight: 1200 };
        const { data } = section as typeof SAMPLE_SECTIONS.coupleProfiles;
        const moved = { ...section, data: { ...data, partnerA: { ...data.partnerA, photoPlace: place } } } as typeof section;
        expect(partnerFrameElement(moved, 'partnerA', themed)).toMatchObject(place);
    });

    it("frames a baptism's parents the same way", () => {
        const { data } = SAMPLE_SECTIONS.parentsPhoto;
        const photo = { source: 'media' as const, mediaId: 'm-1' };
        const parentB = { ...data.parentB, photo, frame: { frameId: 'fr-oval', boxScale: 1, animation: 'none' as const } };
        const section = { ...SAMPLE_SECTIONS.parentsPhoto, data: { ...data, parentB } } as Parameters<typeof partnerFrameElement>[0];
        expect(partnerFrameElement(section, 'parentB', themed)).toMatchObject({ frameId: 'fr-oval', photo });
        expect(partnerFrameElement(section, 'parentA', themed)).toBeNull();
        expect(framesPeople(section, themed)).toBe(true);
    });

    it('keeps the plain layout for guests until there is a photo', () => {
        const { data } = SAMPLE_SECTIONS.parentsPhoto;
        const parentA = { label: '', name: 'A', frame: { frameId: 'fr-oval', boxScale: 1, animation: 'none' as const } };
        const section = { ...SAMPLE_SECTIONS.parentsPhoto, data: { ...data, parentA } } as Parameters<typeof partnerFrameElement>[0];
        expect(framesPeople(section, themed)).toBe(false);
    });

    it('has none on an older event, without a frame, or for one the theme no longer has', () => {
        expect(partnerFrameElement(couple('fr-oval'), 'partnerA', plain)).toBeNull();
        expect(partnerFrameElement(couple(), 'partnerA', themed)).toBeNull();
        expect(partnerFrameElement(couple('gone'), 'partnerA', themed)).toBeNull();
        expect(framesPeople(couple(), themed)).toBe(false);
    });
});
