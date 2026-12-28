import { describe, expect, it } from 'vitest';

import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import {
    buildFeedSectionPreviews,
    feedPreviewNeedsPlaceholder,
    type FeedSectionPreview,
    feedSectionPreview,
    previewPlaces,
    withEventPreview,
} from '@/lib/feedSectionPreview';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import type { InvitationEventData } from '@/lib/invitation/eventLinks';
import type { EventPlace } from '@/lib/invitation/eventPlaces';
import type { NewSectionType } from '@/lib/invitation/newSection';
import { buildRenderContext, type RenderContext, sectionBackground } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { InvitationFontDto } from '@/lib/invitation/uploadedFonts';

describe('feedSectionPreview', () => {
    it("uses the theme's own sample of that type", () => {
        const sample = { ...(SAMPLE_SECTIONS.faq as InvitationSection), id: 'theme-faq' };
        const preview = feedSectionPreview('faq', new Map([[sample.id, sample]]), 'WEDDING');
        expect(preview.type).toBe('faq');
        expect(preview.data).toEqual(sample.data);
        expect(preview.id).toBe('preview-faq');
        expect(preview.visible).toBe(true);
    });

    it('falls back to a new section', () => {
        expect(feedSectionPreview('dressCode', null, 'WEDDING').type).toBe('dressCode');
    });

    it("shows a date in the language it is added in, over the theme's sample", () => {
        const sample = { ...(SAMPLE_SECTIONS.date as InvitationSection), id: 'theme-date' };
        const samples = new Map([[sample.id, sample]]);
        expect(feedSectionPreview('date', samples, 'WEDDING', sectionCopy('en')).data).toMatchObject({
            displayLanguage: 'en',
            day: 'Sunday',
            monthName: 'July',
        });
        expect(feedSectionPreview('date', samples, 'WEDDING', sectionCopy('el')).data).toEqual(sample.data);
    });

    it('strips the effect and the transition', () => {
        const sample = {
            ...(SAMPLE_SECTIONS.faq as InvitationSection),
            style: { ...SAMPLE_SECTIONS.faq.style, effect: { type: 'snow' }, transition: { assetId: 'a-1', edge: 'bottom' } },
        } as unknown as InvitationSection;
        const preview = feedSectionPreview('faq', new Map([[sample.id, sample]]), 'WEDDING');
        expect(preview.style.effect).toBeUndefined();
        expect(preview.style.transition).toBeUndefined();
    });
});

describe('feedSectionPreview photo frames', () => {
    it("stills a photo frame's looping animation", () => {
        const sample = SAMPLE_SECTIONS.photoFrame as InvitationSection;
        const looping = {
            ...sample,
            elements: (sample as Extract<InvitationSection, { type: 'photoFrame' }>).elements.map((element) =>
                element.kind === 'photoFrame' ? { ...element, animation: 'float' } : element,
            ),
        } as InvitationSection;
        const preview = feedSectionPreview('photoFrame', new Map([[looping.id, looping]]), 'WEDDING');
        if (preview.type !== 'photoFrame') throw new Error('expected a photo frame section');
        const frames = preview.elements.filter((element) => element.kind === 'photoFrame');
        expect(frames.length).toBeGreaterThan(0);
        for (const frame of frames) expect(frame.animation).toBe('none');
    });
});

const ctx = buildRenderContext(defaultFeedLayout(), wallThemeDesign(null), () => undefined);

describe('feedPreviewNeedsPlaceholder', () => {
    it('is true for a gallery with no photos', () => {
        expect(feedPreviewNeedsPlaceholder(feedSectionPreview('gallery', null, 'WEDDING'), ctx)).toBe(true);
    });

    it('is false for a gallery whose photos load', () => {
        const withPhotos = buildRenderContext(defaultFeedLayout(), wallThemeDesign(null), () => 'https://example.test/p.jpg');
        expect(feedPreviewNeedsPlaceholder(SAMPLE_SECTIONS.gallery as InvitationSection, withPhotos)).toBe(false);
    });

    it('is false for any other section', () => {
        expect(feedPreviewNeedsPlaceholder(feedSectionPreview('faq', null, 'WEDDING'), ctx)).toBe(false);
    });
});

describe('buildFeedSectionPreviews', () => {
    const base = { document: defaultFeedLayout(), theme: wallThemeDesign(null), media: () => undefined, eventType: 'WEDDING', locale: 'en' };
    const theos: InvitationFontDto = { key: 'theos', familyName: 'Theos', fallback: 'serif', url: '/api/theme-fonts/theos/1.woff2' };

    it('marks the empty gallery for a placeholder and draws without text animation', () => {
        const previews = buildFeedSectionPreviews({ ...base, types: ['gallery', 'faq'], samples: null, fonts: [] });
        expect(previews.items.map((item) => [item.type, item.placeholder])).toEqual([
            ['gallery', true],
            ['faq', false],
        ]);
        expect(previews.ctx.theme.textAnimation).toBe('none');
    });

    it("stands every card on the one page colour of a design made of files, whatever the theme's colours", () => {
        const theme = wallThemeDesign(null);
        const input = {
            types: ['faq', 'locations'] as NewSectionType[],
            document: defaultFeedLayout(),
            theme,
            media: () => undefined,
            eventType: 'BAPTISM',
            samples: null,
            fonts: [],
            locale: 'el',
        };
        const background = ({ section, ctx }: FeedSectionPreview, shared: RenderContext) =>
            sectionBackground(section, 1, ctx ?? shared).style.background;
        const plain = buildFeedSectionPreviews(input);
        expect(background(plain.items[0], plain.ctx)).not.toBe('#bfe3f0');
        const onDesign = buildFeedSectionPreviews({ ...input, pageColor: '#bfe3f0' });
        expect(onDesign.items.map((item) => background(item, onDesign.ctx))).toEqual(['#bfe3f0', '#bfe3f0']);
        expect(onDesign.ctx.themeLook?.page).toBe('#bfe3f0');
    });

    it('declares uploaded fonts that only the samples name', () => {
        const sample = {
            ...(SAMPLE_SECTIONS.faq as InvitationSection),
            style: { ...SAMPLE_SECTIONS.faq.style, font: "'Theos', serif" },
        } as unknown as InvitationSection;
        const samples = { sections: new Map([[sample.id, sample]]), imageUrls: {} };
        expect(buildFeedSectionPreviews({ ...base, types: ['faq'], samples, fonts: [theos] }).fontFaces).toContain('font-family:"Theos"');
        expect(buildFeedSectionPreviews({ ...base, types: ['faq'], samples: null, fonts: [theos] }).fontFaces).toBe('');
    });
});

describe('the Places card (KAN-330)', () => {
    const church: EventPlace = {
        key: 'church',
        sessions: ['Ceremony'],
        name: 'Agios Nikolaos',
        address: 'Athens',
        mapUrl: 'https://maps.test/1',
        source: 'schedule',
    };
    const places = feedSectionPreview('locations', null, 'WEDDING');
    const hint = (_section: InvitationSection, path: string) => `hint:${path}`;

    it("shows the event's own places, as the feed does", () => {
        expect(previewPlaces(places, { iso: null, places: [church] }, hint)).toEqual([church]);
    });

    it("falls back to the section's places, then to its fields' hints", () => {
        const sample = { ...places, data: { ...places.data, ceremony: 'Church', ceremonyAddress: 'Main St' } } as InvitationSection;
        const [first, second] = previewPlaces(sample, { iso: null, places: [] }, hint);
        expect(first).toMatchObject({ name: 'Church', address: 'Main St', sessions: [] });
        expect(first.mapUrl).not.toBe('');
        expect(second).toMatchObject({ name: 'hint:reception', address: 'hint:receptionAddress' });
        expect(previewPlaces(places, undefined, undefined)).toEqual([]);
    });

    it("gives the section's places the theme's picture for their field on weddings and baptisms only", () => {
        const sample = { ...places, data: { ...places.data, ceremony: 'Church', reception: 'Villa' } } as InvitationSection;
        expect(previewPlaces(sample, undefined, undefined, 'WEDDING').map((place) => place.art)).toEqual(['ceremony', 'reception']);
        expect(previewPlaces(sample, undefined, undefined, 'BIRTHDAY').map((place) => place.art)).toEqual([undefined, undefined]);
    });

    it('draws its card with the places, and leaves the other cards as they were', () => {
        const previews = buildFeedSectionPreviews({
            types: ['locations', 'faq'],
            document: defaultFeedLayout(),
            theme: wallThemeDesign(null),
            media: () => undefined,
            eventType: 'WEDDING',
            samples: null,
            fonts: [],
            locale: 'el',
            hint,
            eventDetails: { iso: '2027-07-12T18:30', places: [church] },
        });
        const [locations, faq] = previews.items;
        expect(locations.ctx?.eventDetails?.places).toEqual([church]);
        expect(faq.ctx).toBeUndefined();
        expect(previews.ctx.eventDetails).toBeUndefined();
    });
});

describe('the Date and Countdown cards (KAN-330)', () => {
    const event: InvitationEventData = {
        eventType: 'WEDDING',
        title: 'Eleni & Nikos',
        timezone: 'Europe/Athens',
        startAt: '2027-09-18T15:00:00Z',
        rsvp: null,
        cover: null,
        location: { name: null, address: null, mapsUrl: null },
        sessions: null,
        joinUrl: null,
    };
    const details = { iso: '2027-09-18T18:00', places: [] };
    const document = defaultFeedLayout();
    const card = (type: 'date' | 'countdown') => ({ type, section: feedSectionPreview(type, null, 'WEDDING'), placeholder: false });

    it("counts down to the event's date", () => {
        expect(withEventPreview(card('countdown'), document, ctx, { details, data: event }).ctx?.eventIso).toBe('2027-09-18T18:00');
    });

    it("shows the event's date, as the feed does", () => {
        const date = card('date');
        const shown = withEventPreview(date, document, ctx, { details, data: event }).section;
        expect(shown.data).toMatchObject({ iso: '2027-09-18T18:00', number: '18', yearLabel: '2027' });
    });

    it('keeps their sample while the event has no date', () => {
        const none = { ...event, startAt: null };
        const noDate = { iso: null, places: [] };
        expect(withEventPreview(card('countdown'), document, ctx, { details: noDate, data: none }).ctx).toBeUndefined();
        expect(withEventPreview(card('date'), document, ctx, { details: noDate, data: none }).section).toEqual(card('date').section);
    });
});
