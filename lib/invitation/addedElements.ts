import type { Draft } from 'immer';

import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationElement } from '@/lib/invitation/elements';
import { MAX_SHORT_TEXT } from '@/lib/invitation/primitives';
import type { SectionSlot } from '@/lib/invitation/sectionActions';
import { type InvitationSection, isSaveMyDateSectionType } from '@/lib/invitation/sections';
import { MAX_ELEMENTS } from '@/lib/invitation/textEditing';

// The elements a host adds from the "+" between sections (KAN-336, KAN-337). As in the old editor, each goes at the
// end of the section above the "+" that was pressed, not into a section of its own.

type DocumentDraft = Draft<InvitationDocument>;

export const ADDED_ELEMENT_KINDS = ['spacer', 'link'] as const;
export type AddedElementKind = (typeof ADDED_ELEMENT_KINDS)[number];

// The old editor's new spacer.
export const NEW_SPACER_HEIGHT = 40;

// The gradient icon of its row in the "+" sheets, beside the section icons.
export function addedElementIcon(kind: AddedElementKind): string {
    return `/icons/sections/${kind}.svg`;
}

// An empty link shows the renderer's fallback text ("See more"), as guests see it, until the host types one.
export function newAddedElement(kind: AddedElementKind, id: string): InvitationElement {
    return kind === 'spacer' ? { id, kind: 'spacer', height: NEW_SPACER_HEIGHT } : { id, kind: 'link', text: '', url: '' };
}

// A Save my date section that draws its elements and has room for one more. Not a locked one (the footer), nor the
// feed's own blocks, which draw no elements.
export function takesAddedElements(section: Pick<InvitationSection, 'type' | 'locked' | 'elements'>): boolean {
    return !section.locked && section.type !== 'footer' && isSaveMyDateSectionType(section.type) && section.elements.length < MAX_ELEMENTS;
}

// The section above an invitation editor "+": the slot's own section for a "+" after it, the one before for a "+"
// before it. The "+" above the first section has none.
export function sectionAboveSlot(sections: readonly Pick<InvitationSection, 'id'>[], slot: SectionSlot): string | null {
    const index = sections.findIndex((section) => section.id === slot.id);
    if (index === -1) return null;
    const above = slot.place === 'after' ? index : index - 1;
    return sections[above]?.id ?? null;
}

// What the "+" offers to add to that section: both kinds, or nothing.
export function addedElementKinds(sections: readonly InvitationSection[], sectionId: string | null): AddedElementKind[] {
    const section = sectionId ? sections.find((item) => item.id === sectionId) : undefined;
    return section && takesAddedElements(section) ? [...ADDED_ELEMENT_KINDS] : [];
}

// Puts the element last in its section; a section that can't take it is left as it is.
export function appendElement(sectionId: string, element: InvitationElement) {
    return (draft: DocumentDraft) => {
        const section = draft.sections.find((item) => item.id === sectionId);
        if (section && takesAddedElements(section)) section.elements.push(element as Draft<InvitationElement>);
    };
}

// Takes an element away from whichever unlocked section holds it (element ids are unique in the invitation).
export function removeElement(elementId: string) {
    return (draft: DocumentDraft) => {
        const section = draft.sections.find((item) => item.elements.some((element) => element.id === elementId));
        if (section && !section.locked) section.elements = section.elements.filter((element) => element.id !== elementId);
    };
}

export type LinkElement = Extract<InvitationElement, { kind: 'link' }>;

// A link button's text or address, wherever it is (KAN-337: the text is typed on the page, the address in its popup).
export function setLinkElement(elementId: string, patch: { text?: string; url?: string }) {
    return (draft: DocumentDraft) => {
        const section = draft.sections.find((item) => item.elements.some((element) => element.id === elementId));
        const element = section?.elements.find((item) => item.id === elementId);
        if (section && !section.locked && element?.kind === 'link') Object.assign(element, patch);
    };
}

// What the host typed as a button's text: one line, as long as a short text may be.
export function linkTextOf(typed: string): string {
    return typed.replace(/\s+/g, ' ').trim().slice(0, MAX_SHORT_TEXT);
}
