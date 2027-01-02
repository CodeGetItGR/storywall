// The feed editor's first-time tour (KAN-339): the same card and spotlight as the Save my date editor's
// (lib/invitation/editorTour), with the feed editor's own steps. It opens by itself the first time this browser opens
// edit mode; the "?" in edit mode's row starts it again.

import { hasFeedHeightHandle } from '@/lib/feedToolsRoom';
import { ADDED_ELEMENT_KINDS, type AddedElementKind, takesAddedElements } from '@/lib/invitation/addedElements';
import { EDITOR_TOUR_ATTRIBUTE } from '@/lib/invitation/editorTour';
import { hasPhotoField } from '@/lib/invitation/photoSlots';
import type { InvitationSection } from '@/lib/invitation/sections';

export type FeedTourStepId = 'welcome' | 'text' | 'add' | 'sectionTools' | 'photos' | 'themes' | 'preview' | 'save' | 'publish';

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

// Where edit mode saves by itself (FeedEditSource.autosave) there is no Save: the last step is Publish.
export const FEED_TOUR_STEPS_AUTOSAVED: readonly FeedTourStep[] = FEED_TOUR_STEPS.map((step) =>
    step.id === 'save' ? { id: 'publish', target: marked('publish') } : step,
);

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
export function feedTourSteps(
    photoTools: readonly FeedTourPhotoTool[],
    isOnPage: (selector: string) => boolean,
    steps: readonly FeedTourStep[] = FEED_TOUR_STEPS,
): FeedTourStep[] {
    return steps.filter((step) => {
        if (step.id === 'photos') return photoTools.length > 0;
        return step.target === null || isOnPage(step.target);
    });
}

// The tools that came after the first tour (KAN-343), as rows under the step that covers them: the + sheet's Space and
// Link button, the block's height bar, the invitation text's ready-made texts and the Theme sheet's fonts. Each
// only when the page has it.
export type FeedTourExtras = {
    // Add a section: what the + sheet offers besides sections.
    addElements: readonly AddedElementKind[];
    // Section tools: the grey bar on a block's bottom edge.
    heightBar: boolean;
    // Edit text: the ready-made texts in the invitation text's settings.
    readyTexts: boolean;
    // Themes: the picked design's fonts, the Theme sheet's second tab.
    fontStyle: boolean;
};

export const NO_FEED_TOUR_EXTRAS: FeedTourExtras = { addElements: [], heightBar: false, readyTexts: false, fontStyle: false };

type FeedTourExtrasInput = {
    sections: readonly InvitationSection[];
    // Edit mode draws the blocks in their Save my date look, which is where the height bar sits.
    look: boolean;
    // The event type has ready-made texts.
    hasReadyTexts: boolean;
    // The feed wears a Save my date design, for which the Theme sheet offers the fonts.
    onDesign?: boolean;
    // The event type has font pairings.
    hasFontPairings?: boolean;
};

export function feedTourExtras({ sections, look, hasReadyTexts, onDesign = false, hasFontPairings = false }: FeedTourExtrasInput): FeedTourExtras {
    return {
        addElements: sections.some(takesAddedElements) ? ADDED_ELEMENT_KINDS : [],
        heightBar: look && sections.some(hasFeedHeightHandle),
        readyTexts: hasReadyTexts && sections.some((section) => section.type === 'invitation'),
        fontStyle: onDesign && hasFontPairings,
    };
}
