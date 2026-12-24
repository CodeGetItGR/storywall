import type { Draft } from 'immer';

import { appendFeedSection } from '@/lib/feedEditing';
import type { InvitationDocument } from '@/lib/invitation/document';
import { faqItemHasContent, personHasContent, stayHasContent } from '@/lib/invitation/listContent';
import { addListItem, updateListItem } from '@/lib/invitation/listEdits';
import { createSection } from '@/lib/invitation/newSection';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';
import type { LayoutRecipe, SetupContext } from '@/lib/invitationSetup/extras';
import { instagramHandle, instagramHref } from '@/lib/vendors';

// What the setup wizard's forms write in the invitation. Each form fills in only the fields it shows; whatever else a
// section holds stays.

export type SectionOf<T extends SectionType> = Extract<InvitationSection, { type: T }>;

// Changes one section of the given type; nothing when it is gone.
export function editSection<T extends SectionType>(id: string, type: T, change: (section: Draft<SectionOf<T>>) => void): LayoutRecipe {
    return (draft) => {
        const section = draft.sections.find((item) => item.id === id);
        if (section?.type === type) change(section as unknown as Draft<SectionOf<T>>);
    };
}

// The whole invitation as it was, or as someone else saved it.
export function replaceDocument(document: InvitationDocument): LayoutRecipe {
    return (draft) => {
        Object.assign(draft, document);
    };
}

// --- Invitation text ----------------------------------------------------------------------------------------------

// Puts the text in the invitation's text section, adding one when it has none. A hidden one shows once it has a text.
export function setSetupText(text: string, { eventType, copy }: Pick<SetupContext, 'eventType' | 'copy'>): LayoutRecipe {
    return (draft) => {
        if (!draft.sections.some((section) => section.type === 'invitation')) {
            appendFeedSection(createSection('invitation', eventType, undefined, copy), { rsvpMoves: true })(draft);
        }
        const section = draft.sections.find((item) => item.type === 'invitation');
        if (section?.type !== 'invitation') return;
        section.data.text = text;
        if (text.trim()) section.visible = true;
    };
}

// --- Sponsors -----------------------------------------------------------------------------------------------------

export function addSponsor(sectionId: string, id: string): LayoutRecipe {
    return addListItem(sectionId, 'sponsors', id);
}

// Names a person, adding them when the section holds nobody by that id yet. Their photo stays.
export function nameSponsor(sectionId: string, id: string, name: string): LayoutRecipe {
    return (draft) => {
        const section = draft.sections.find((item) => item.id === sectionId);
        if (section?.type === 'weddingSponsors' && !section.data.sponsors.some((sponsor) => sponsor.id === id)) addSponsor(sectionId, id)(draft);
        updateListItem(sectionId, 'sponsors', id, { name })(draft);
    };
}

// Drops the people without a name or a photo. One stays when nobody has either, as a new section starts with one.
export function dropEmptySponsors(sectionId: string): LayoutRecipe {
    return editSection(sectionId, 'weddingSponsors', ({ data }) => {
        const filled = data.sponsors.filter((sponsor) => personHasContent(sponsor));
        const left = filled.length > 0 ? filled : data.sponsors.slice(0, 1);
        if (left.length < data.sponsors.length) data.sponsors = left;
    });
}

// --- Lists --------------------------------------------------------------------------------------------------------

export type SetupListType = 'faq' | 'accommodation';
export type SetupListItem = SectionOf<SetupListType>['data']['items'][number];

const EMPTY_ITEMS: { [T in SetupListType]: (id: string) => SectionOf<T>['data']['items'][number] } = {
    faq: (id) => ({ id, question: '', answer: '' }),
    accommodation: (id) => ({ id, name: '', address: '', phone: '', email: '', website: '', mapUrl: '' }),
};

// The section format's own limits.
export const LIST_MAX: Record<SetupListType, number> = { faq: 50, accommodation: 30 };

// The two fields each row of a list has in the wizard.
export const LIST_FIELDS = { faq: ['question', 'answer'], accommodation: ['name', 'address'] } as const satisfies Record<SetupListType, readonly [string, string]>;

// An answer alone counts here, so a half-typed row isn't dropped while the host is on it.
export function listItemFilled(type: SetupListType, item: SetupListItem): boolean {
    if (type === 'faq') return faqItemHasContent(item as never) || Boolean((item as { answer: string }).answer.trim());
    return stayHasContent(item as never);
}

function editItems(sectionId: string, type: SetupListType, change: (items: SetupListItem[]) => SetupListItem[]): LayoutRecipe {
    return editSection(sectionId, type, (section) => {
        const data = section.data as { items: SetupListItem[] };
        data.items = change(data.items);
    });
}

// Leaves one empty row, being filled in, and drops the others.
export function openNewItem(sectionId: string, type: SetupListType, id: string): LayoutRecipe {
    return editItems(sectionId, type, (items) => [...items.filter((item) => listItemFilled(type, item)), EMPTY_ITEMS[type](id)]);
}

export function setItemField(sectionId: string, type: SetupListType, itemId: string, field: string, value: string): LayoutRecipe {
    return editItems(sectionId, type, (items) => items.map((item) => (item.id === itemId ? { ...item, [field]: value } : item)));
}

export function removeItem(sectionId: string, type: SetupListType, itemId: string): LayoutRecipe {
    return editItems(sectionId, type, (items) => items.filter((item) => item.id !== itemId));
}

// keep: the row being filled in.
export function dropEmptyItems(sectionId: string, type: SetupListType, keep: string | null = null): LayoutRecipe {
    return (draft) => {
        const section = draft.sections.find((item) => item.id === sectionId);
        if (section?.type !== type) return;
        const items = section.data.items as SetupListItem[];
        // Only when there is something to drop, so just opening the form changes nothing.
        if (items.every((item) => item.id === keep || listItemFilled(type, item))) return;
        editItems(sectionId, type, (all) => all.filter((item) => item.id === keep || listItemFilled(type, item)))(draft);
    };
}

// --- Contact ------------------------------------------------------------------------------------------------------

export type SetupContactField = 'phone' | 'instagram' | 'email';

// The account's name, as the field shows it; a link to somewhere else stays whole.
export function shownInstagram(link: string): string {
    if (!link.trim()) return '';
    const handle = instagramHandle(link);
    return handle ? `@${handle}` : link;
}

// What the section saves: a link to the account. null: not an account's name or link.
export function instagramLink(typed: string): string | null {
    return typed.trim() ? instagramHref(typed) : '';
}

// --- Dress code ---------------------------------------------------------------------------------------------------

export const DRESS_COLORS = [
    '#ffffff',
    '#e6d5c3',
    '#c9ae8c',
    '#8a6f56',
    '#7d8a6a',
    '#b7c4b1',
    '#e8b7b7',
    '#a34a4a',
    '#8fa6bf',
    '#2f4058',
    '#b79ac8',
    '#1f1f1f',
] as const;

const MAX_COLORS = 12;

export function toggleColor(colors: readonly string[], color: string): string[] {
    const without = colors.filter((item) => item.toLowerCase() !== color);
    if (without.length < colors.length) return without;
    return colors.length >= MAX_COLORS ? [...colors] : [...colors, color];
}
