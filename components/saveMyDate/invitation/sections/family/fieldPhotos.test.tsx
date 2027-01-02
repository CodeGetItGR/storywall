import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection as Section, PhotoPlace } from '@/lib/invitation/sections';

vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
afterEach(cleanup);

const photo = { source: 'media' as const, mediaId: 'm-1' };
const person = (photoPlace?: PhotoPlace) => ({ photo, ...(photoPlace && { photoPlace }) });
const { baby, parentsPhoto, godparents, weddingSponsors, coupleProfiles, photo: band } = SAMPLE_SECTIONS;

// Each section with one single photo, with or without a saved place.
const SECTIONS: Record<string, (place?: PhotoPlace) => unknown> = {
    baby: (place) => ({ ...baby, data: { ...baby.data, babyPhoto: photo, ...(place && { babyPhotoPlace: place }) } }),
    parents: (place) => ({
        ...parentsPhoto,
        data: { ...parentsPhoto.data, parentA: { label: '', name: 'A', ...person(place) }, parentB: { label: '', name: 'B' } },
    }),
    godparents: (place) => ({ ...godparents, data: { ...godparents.data, godparents: [{ id: 'g1', name: 'A', ...person(place) }] } }),
    sponsors: (place) => ({ ...weddingSponsors, data: { ...weddingSponsors.data, sponsors: [{ id: 's1', name: 'A', ...person(place) }] } }),
    couple: (place) => ({
        ...coupleProfiles,
        data: {
            ...coupleProfiles.data,
            partnerA: { ...coupleProfiles.data.partnerA, photo, photoPlace: place },
            partnerB: { ...coupleProfiles.data.partnerB, photo: undefined },
        },
    }),
    graduates: (place) => ({
        ...SAMPLE_SECTIONS.graduates,
        data: { title: 'T', graduates: [{ id: 'g1', name: 'A', degree: '', university: '', ...person(place) }] },
    }),
    band: (place) => ({ ...band, data: { photo, imageY: 30, ...(place && { photoPlace: place }) } }),
};

function photoStyle(name: string, place?: PhotoPlace) {
    const ctx = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, (id) => `/media/${id}.jpg`);
    render(<InvitationSection section={SECTIONS[name](place) as Section} index={1} ctx={ctx} />);
    return document.querySelector<HTMLImageElement>('img[src="/media/m-1.jpg"]')!.style;
}

describe("a section's own photo, for guests", () => {
    it.each(Object.keys(SECTIONS))('is where the host left it: %s', (name) => {
        const style = photoStyle(name, { imageX: 30, imageY: 50, zoom: 2, imageWidth: 0, imageHeight: 0 });
        expect(style.objectPosition).toBe('70% 50%');
        expect(style.transform).toBe('scale(2)');
        expect(style.transformOrigin).toBe('70% 50%');
    });

    it.each(Object.keys(SECTIONS).filter((name) => name !== 'band'))('looks as it did until it is moved: %s', (name) => {
        expect(photoStyle(name).cssText).toBe('');
    });

    it('keeps the band at its older position until it is moved', () => {
        expect(photoStyle('band').objectPosition).toBe('50% 30%');
    });
});
