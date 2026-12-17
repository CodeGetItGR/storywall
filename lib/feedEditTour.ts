// The feed editor's first-time tour (KAN-339): the same card and spotlight as the Save my date editor's
// (lib/invitation/editorTour), with the feed editor's own steps. It opens by itself the first time this browser opens
// edit mode; the "?" in edit mode's row starts it again.

import { EDITOR_TOUR_ATTRIBUTE } from '@/lib/invitation/editorTour';
import { hasPhotoField } from '@/lib/invitation/photoSlots';
import type { InvitationSection } from '@/lib/invitation/sections';

export type FeedTourStepId = 'welcome' | 'text' | 'add' | 'sectionTools' | 'photos' | 'themes' | 'preview' | 'save';

export type FeedTourStep = {
    id: FeedTourStepId;
    // What the step lights up; null keeps the card in the middle with nothing lit.
    target: string | null;
};

const marked = (name: string) => `[${EDITOR_TOUR_ATTRIBUTE}="${name}"]`;

export const FEED_TOUR_STEPS: readonly FeedTourStep[] = [
    { id: 'welcome', target: null },
    // The first Save my date text on the page.
    { id: 'text', target: '[data-smd-text]' },
    { id: 'add', target: marked('feedAdd') },
    { id: 'sectionTools', target: null },
    // Only when the page has photo tools.
    { id: 'photos', target: null },
    // Only when edit mode has the Themes button.
    { id: 'themes', target: marked('themes') },
    { id: 'preview', target: marked('preview') },
    { id: 'save', target: marked('save') },
];

// Not tied to an event: another event's edit mode doesn't bring the tour back.
export const FEED_TOUR_SEEN_KEY = 'storywall:feed-edit-tour:seen:v1';

// The photo tools the photos step names, in the order it lists them.
export type FeedTourPhotoTool = 'change' | 'delete' | 'move' | 'zoomIn' | 'zoomOut' | 'addPhotos';

type PhotoToolsInput = {
    // The blocks edit mode draws.
    sections: readonly InvitationSection[];
    // The theme's frame on the cover, with its camera, move and zoom.
    coverFrame: boolean;
};

// The photo tools the page has, empty places included, since the camera is on them too: the camera on any photo
// place, delete on a person's photo and on a photo the host added, move and zoom in a frame, and the first photos of
// an empty gallery.
export function feedTourPhotoTools({ sections, coverFrame }: PhotoToolsInput): FeedTourPhotoTool[] {
    // A frame with no frame chosen shows nothing to the host.
    const hasFrame =
        coverFrame || sections.some((section) => section.elements.some((element) => element.kind === 'photoFrame' && element.frameId !== ''));
    const hasField = sections.some(hasPhotoField);
    // A Photo section's photo has the camera only; every other photo place is a person's.
    const hasPerson = sections.some((section) => section.type !== 'photo' && hasPhotoField(section));
    const hasAdded = sections.some((section) => section.elements.some((element) => element.kind === 'image'));
    const hasEmptyGallery = sections.some((section) => section.type === 'gallery' && section.data.images.length === 0);

    const tools: FeedTourPhotoTool[] = [];
    if (hasFrame || hasField) tools.push('change');
    if (hasPerson || hasAdded) tools.push('delete');
    if (hasFrame) tools.push('move', 'zoomIn', 'zoomOut');
    if (hasEmptyGallery) tools.push('addPhotos');
    return tools;
}

// The steps to show: photos only with photo tools, and a step that lights a part only when that part is on the page.
export function feedTourSteps(photoTools: readonly FeedTourPhotoTool[], isOnPage: (selector: string) => boolean): FeedTourStep[] {
    return FEED_TOUR_STEPS.filter((step) => {
        if (step.id === 'photos') return photoTools.length > 0;
        return step.target === null || isOnPage(step.target);
    });
}
