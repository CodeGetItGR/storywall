import { describe, expect, it } from 'vitest';

import type { InvitationDocument } from '@/lib/invitation/document';
import {
    EDITOR_TOUR_SEEN_KEY,
    EDITOR_TOUR_STEPS,
    editorTourPhotoTools,
    editorTourSteps,
    hasSeenEditorTour,
    markEditorTourSeen,
    spotlightRect,
    tourCardPlacement,
} from '@/lib/invitation/editorTour';
import { sampleDraftDocument } from '@/lib/invitation/sampleDraft';
import type { InvitationSection } from '@/lib/invitation/sections';

const viewport = { width: 1280, height: 800 };
const card = { width: 350, height: 180 };

function memoryStorage() {
    const values = new Map<string, string>();
    return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => void values.set(key, value) };
}

describe('editor tour steps', () => {
    it('covers only the tools the editor has, in the old order', () => {
        expect(EDITOR_TOUR_STEPS.map((step) => step.id)).toEqual(['welcome', 'text', 'add', 'preview', 'sectionTools', 'photos', 'publish']);
    });

    it('keeps the welcome, the section tools and the photos in the middle', () => {
        expect(EDITOR_TOUR_STEPS.filter((step) => step.target === null).map((step) => step.id)).toEqual(['welcome', 'sectionTools', 'photos']);
    });

    it('has the photos step only when the invitation has photo tools', () => {
        expect(editorTourSteps(['change']).map((step) => step.id)).toEqual(EDITOR_TOUR_STEPS.map((step) => step.id));
        expect(editorTourSteps([]).map((step) => step.id)).toEqual(['welcome', 'text', 'add', 'preview', 'sectionTools', 'publish']);
    });
});

describe('photo tools in the tour', () => {
    const sample = sampleDraftDocument();
    const only = (...types: InvitationSection['type'][]): Pick<InvitationDocument, 'sections'> => ({
        sections: sample.sections.filter((section) => types.includes(section.type)),
    });

    it('names every tool for an invitation with a frame and a photo section', () => {
        expect(editorTourPhotoTools(sample)).toEqual(['change', 'move', 'zoomIn', 'zoomOut', 'resize', 'band']);
    });

    it('names the camera alone for a photo place with no frame or photo section', () => {
        expect(editorTourPhotoTools(only('top', 'baby'))).toEqual(['change']);
        expect(editorTourPhotoTools(only('coupleProfiles'))).toEqual(['change']);
        expect(editorTourPhotoTools(only('godparents'))).toEqual(['change']);
    });

    it('names the camera and the frame tools for a frame', () => {
        expect(editorTourPhotoTools(only('top', 'photoFrame'))).toEqual(['change', 'move', 'zoomIn', 'zoomOut', 'resize']);
    });

    it('names the camera and the up and down for a photo section', () => {
        expect(editorTourPhotoTools(only('photo'))).toEqual(['change', 'band']);
    });

    it('names nothing without a photo place', () => {
        expect(editorTourPhotoTools(only('top', 'invitation', 'rsvp', 'footer'))).toEqual([]);
        // A list with no one in it, and a frame with no frame chosen, have no photo to change.
        const noPeople = only('godparents').sections.map((section) =>
            section.type === 'godparents' ? { ...section, data: { ...section.data, godparents: [] } } : section,
        );
        expect(editorTourPhotoTools({ sections: noPeople })).toEqual([]);
        const noFrame = only('photoFrame').sections.map((section) => ({
            ...section,
            elements: section.elements.map((element) => (element.kind === 'photoFrame' ? { ...element, frameId: '' } : element)),
        }));
        expect(editorTourPhotoTools({ sections: noFrame })).toEqual([]);
    });
});

describe('seen state', () => {
    it('remembers the tour once marked', () => {
        const storage = memoryStorage();
        expect(hasSeenEditorTour(storage)).toBe(false);
        markEditorTourSeen(storage);
        expect(hasSeenEditorTour(storage)).toBe(true);
        expect(storage.getItem(EDITOR_TOUR_SEEN_KEY)).toBe('1');
    });

    it('copes with storage that is missing or throws', () => {
        const broken = {
            getItem: () => {
                throw new Error('blocked');
            },
            setItem: () => {
                throw new Error('blocked');
            },
        };
        expect(hasSeenEditorTour(broken)).toBe(false);
        expect(() => markEditorTourSeen(broken)).not.toThrow();
        expect(hasSeenEditorTour(null)).toBe(false);
    });
});

describe('spotlightRect', () => {
    it('adds room around the part', () => {
        expect(spotlightRect({ left: 100, top: 100, width: 40, height: 40 }, viewport)).toEqual({ left: 92, top: 92, width: 56, height: 56 });
    });

    it('stays inside the screen', () => {
        const spot = spotlightRect({ left: 0, top: 0, width: 1280, height: 40 }, viewport);
        expect(spot.left).toBe(4);
        expect(spot.top).toBe(4);
        expect(spot.left + spot.width).toBe(1276);
    });
});

describe('tourCardPlacement', () => {
    it('centres the card with nothing lit', () => {
        expect(tourCardPlacement(null, viewport, card)).toEqual({ kind: 'center' });
    });

    it('puts the card along the bottom on narrow screens', () => {
        expect(tourCardPlacement({ left: 10, top: 10, width: 40, height: 40 }, { width: 390, height: 800 }, card)).toEqual({ kind: 'bottom' });
    });

    it('puts the card to the right of the part where it fits', () => {
        expect(tourCardPlacement({ left: 100, top: 200, width: 40, height: 40 }, viewport, card)).toEqual({ kind: 'beside', left: 156, top: 200 });
    });

    it('falls back to the left for a part near the right edge', () => {
        expect(tourCardPlacement({ left: 1180, top: 100, width: 60, height: 40 }, viewport, card)).toEqual({ kind: 'beside', left: 814, top: 100 });
    });

    it('keeps the card on screen when nothing fits', () => {
        const placement = tourCardPlacement({ left: 0, top: 0, width: 1280, height: 790 }, viewport, card);
        expect(placement).toEqual({ kind: 'beside', left: 14, top: 606 });
    });
});
