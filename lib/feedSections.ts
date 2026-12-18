import type { Draft } from 'immer';

import { PLAIN_FEED_STYLE } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import { newSectionId } from '@/lib/invitation/newSection';
import { FEED_PROMPT_MAX_LENGTH, type FeedModeSectionType, type InvitationSection } from '@/lib/invitation/sections';

// Feed mode's sections: what a new one holds, and the edits to its content. They take no style.

const EMPTY_DATA: { [T in FeedModeSectionType]: Extract<InvitationSection, { type: T }>['data'] } = {
    feedSchedule: {},
    feedPrompt: { text: '' },
    feedHeOrShe: {},
    feedPinned: { photos: [] },
};

export function createFeedModeSection(type: FeedModeSectionType, newId: () => string = newSectionId): InvitationSection {
    return {
        id: newId(),
        type,
        name: type,
        visible: true,
        locked: false,
        data: EMPTY_DATA[type],
        textStyles: {},
        elements: [],
        style: PLAIN_FEED_STYLE,
    } as InvitationSection;
}

export function setFeedPromptText(id: string, text: string) {
    return (draft: Draft<InvitationDocument>) => {
        const section = draft.sections.find((item) => item.id === id);
        if (section?.type === 'feedPrompt') section.data.text = text.slice(0, FEED_PROMPT_MAX_LENGTH);
    };
}

// The prompt as the host saved it, shown or hidden, for the in-place edit to start from (KAN-344); '' without one.
export function savedFeedPromptText(sections: readonly InvitationSection[]): string {
    const prompt = sections.find((section) => section.type === 'feedPrompt');
    return prompt?.type === 'feedPrompt' ? prompt.data.text : '';
}

// The prompt kept to one line: line breaks, with the spaces around them, become one space (KAN-344).
export function oneLinePrompt(text: string): string {
    return text.replace(/\s*\n\s*/g, ' ').slice(0, FEED_PROMPT_MAX_LENGTH);
}

// The layout with the host's photo prompt set to `text`, edited in place on the feed (KAN-344): its prompt section gets
// the text and shows, or a new prompt section is added last when the layout has none.
export function withFeedPromptText(document: InvitationDocument, text: string, newId: () => string = newSectionId): InvitationDocument {
    const clean = oneLinePrompt(text.trim()).trim();
    const has = hasFeedSection(document.sections, 'feedPrompt');
    const sections = has
        ? document.sections.map((section) => (section.type === 'feedPrompt' ? { ...section, visible: true, data: { ...section.data, text: clean } } : section))
        : [...document.sections, { ...createFeedModeSection('feedPrompt', newId), data: { text: clean } } as InvitationSection];
    return { ...document, sections };
}

// Whether a layout holds a section of this type, shown or hidden. A feed holds at most one of each.
export function hasFeedSection(sections: readonly Pick<InvitationSection, 'type'>[], type: FeedModeSectionType): boolean {
    return sections.some((section) => section.type === type);
}

// The Add sheet's live picture of a feed section: the prompt with its placeholder line.
export function feedPreviewSection(type: FeedModeSectionType, promptPlaceholder: string): InvitationSection {
    const section = createFeedModeSection(type, () => `preview-${type}`);
    return section.type === 'feedPrompt' ? { ...section, data: { text: promptPlaceholder } } : section;
}

// The host's photo prompt among a frame's Feed sections: its text, or null without one (or with an empty one).
export function feedPromptText(sections: readonly InvitationSection[]): string | null {
    const prompt = sections.find((section) => section.type === 'feedPrompt');
    const text = prompt?.type === 'feedPrompt' ? prompt.data.text.trim() : '';
    return text || null;
}
