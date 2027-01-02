import { describe, expect, it } from 'vitest';

import { FEED_TOUR_STEPS, FEED_TOUR_STEPS_AUTOSAVED, feedTourExtras, feedTourPhotoTools, feedTourSteps } from '@/lib/feedEditTour';
import { sampleDraftDocument } from '@/lib/invitation/sampleDraft';
import type { InvitationSection } from '@/lib/invitation/sections';

const sample = sampleDraftDocument();
const only = (...types: InvitationSection['type'][]) => sample.sections.filter((section) => types.includes(section.type));
const tools = (sections: InvitationSection[], coverFrame = false) => feedTourPhotoTools({ sections, coverFrame });

describe('feed tour steps', () => {
    it('runs from welcome to Save, with photos after the section tools', () => {
        expect(FEED_TOUR_STEPS.map((step) => step.id)).toEqual(['welcome', 'text', 'add', 'sectionTools', 'photos', 'themes', 'preview', 'save']);
    });

    it('ends on Publish where everything saves by itself', () => {
        const ids = feedTourSteps(['change'], () => true, FEED_TOUR_STEPS_AUTOSAVED).map((step) => step.id);
        expect(ids).toEqual(['welcome', 'text', 'add', 'sectionTools', 'photos', 'themes', 'preview', 'publish']);
    });

    it('leaves out photos without photo tools, and a step whose part is not on the page', () => {
        const all = () => true;
        expect(feedTourSteps(['change'], all)).toHaveLength(8);
        expect(feedTourSteps([], all).map((step) => step.id)).not.toContain('photos');

        const noTextNoThemes = (selector: string) => selector !== '[data-smd-text]' && !selector.includes('themes');
        expect(feedTourSteps(['change'], noTextNoThemes).map((step) => step.id)).toEqual([
            'welcome',
            'add',
            'sectionTools',
            'photos',
            'preview',
            'save',
        ]);
    });
});

describe('photo tools in the feed tour', () => {
    it('names the camera and the frame tools for a frame', () => {
        expect(tools(only('photoFrame'))).toEqual(['change', 'move', 'zoomIn', 'zoomOut']);
    });

    it('names the frame tools for the theme frame on the cover', () => {
        expect(tools([], true)).toEqual(['change', 'move', 'zoomIn', 'zoomOut']);
    });

    it('names the camera alone for a photo section', () => {
        expect(tools(only('photo'))).toEqual(['change']);
    });

    it('names the camera and delete for a person photo', () => {
        expect(tools(only('godparents'))).toEqual(['change', 'delete']);
        expect(tools(only('coupleProfiles'))).toEqual(['change', 'delete']);
    });

    it('names delete for a photo the host added', () => {
        const [rsvp] = only('rsvp');
        const added = {
            ...rsvp,
            elements: [...rsvp.elements, { id: 'added', kind: 'image', image: { source: 'media', mediaId: 'm-1' }, width: 200 }],
        } as InvitationSection;
        expect(tools([added])).toEqual(['delete']);
    });

    it('names add photos for an empty gallery only', () => {
        const [gallery] = only('gallery');
        if (gallery.type !== 'gallery') throw new Error('sample has a gallery');
        expect(tools([gallery])).toEqual([]);
        expect(tools([{ ...gallery, data: { ...gallery.data, images: [] } }])).toEqual(['addPhotos']);
    });

    it('names nothing without a photo place', () => {
        expect(tools(only('invitation', 'rsvp', 'footer'))).toEqual([]);
        // A frame with no frame chosen shows nothing to the host.
        const noFrame = only('photoFrame').map((section) => ({
            ...section,
            elements: section.elements.map((element) => (element.kind === 'photoFrame' ? { ...element, frameId: '' } : element)),
        })) as InvitationSection[];
        expect(tools(noFrame)).toEqual([]);
    });
});

describe('feed tour extras (KAN-343)', () => {
    const extras = (sections: InvitationSection[], look = true, hasReadyTexts = true) => feedTourExtras({ sections, look, hasReadyTexts });

    it('names Space, Link button, the height bar and ready-made texts on a page that has them all', () => {
        expect(extras(only('invitation', 'date'))).toEqual({ addElements: ['spacer', 'link'], heightBar: true, readyTexts: true, fontStyle: false });
    });

    it('has nothing for a page without Save my date blocks', () => {
        expect(extras([])).toEqual({ addElements: [], heightBar: false, readyTexts: false, fontStyle: false });
    });

    it('leaves out Space and Link when no block takes them', () => {
        const locked = only('date').map((section) => ({ ...section, locked: true }));
        expect(extras(locked).addElements).toEqual([]);
    });

    it('leaves out the height bar when the blocks are drawn without their look, or only the footer has one', () => {
        expect(extras(only('date'), false).heightBar).toBe(false);
        const footer = { ...only('date')[0], type: 'footer' } as InvitationSection;
        expect(extras([footer]).heightBar).toBe(false);
    });

    it('names ready-made texts only with an invitation text block, and only when its event type has some', () => {
        expect(extras(only('date')).readyTexts).toBe(false);
        expect(extras(only('invitation'), true, false).readyTexts).toBe(false);
    });

    it('names the font style only on a Save my date design whose event type has pairings', () => {
        const fontStyle = (onDesign: boolean, hasFontPairings: boolean) =>
            feedTourExtras({ sections: [], look: true, hasReadyTexts: false, onDesign, hasFontPairings }).fontStyle;
        expect(fontStyle(true, true)).toBe(true);
        expect(fontStyle(false, true)).toBe(false);
        expect(fontStyle(true, false)).toBe(false);
    });
});
