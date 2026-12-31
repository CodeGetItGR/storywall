import type { Draft } from 'immer';

import { appendFeedSection } from '@/lib/feedEditing';
import type { InvitationDocument } from '@/lib/invitation/document';
import { faqItemHasContent, graduateHasContent, personHasContent, stayHasContent } from '@/lib/invitation/listContent';
import { addListItem, deleteListItem, EDITABLE_LISTS, updateListItem } from '@/lib/invitation/listEdits';
import { createSection } from '@/lib/invitation/newSection';
import type { Graduate, InvitationSection, SectionType } from '@/lib/invitation/sections';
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

// Where the cover photo sits in the theme's frame, as in another copy of the invitation.
export function copyCoverPhotoPlace(from: InvitationDocument): LayoutRecipe {
    return (draft) => {
        for (const cover of draft.sections) {
            if (cover.type !== 'feedCover') continue;
            const kept = from.sections.find((section) => section.id === cover.id);
            if (kept?.type === 'feedCover' && kept.data.framePhoto) cover.data.framePhoto = kept.data.framePhoto;
            else delete cover.data.framePhoto;
        }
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

// --- The couple ---------------------------------------------------------------------------------------------------

export type SetupPartner = 'partnerA' | 'partnerB';
export type PartnerHeading = 'bride' | 'groom';
type HeadingCopy = SetupContext['copy'];

// The words that say it: the couple's section's own, and the shorter ones of the contacts and the sample invitations.
const HEADING_WORDS = { bride: ['bride', 'coupleContactBride'], groom: ['groom', 'coupleContactGroom'] } as const;

// Which of the two a partner's heading says; null when it says something else, or nothing.
export function partnerHeading(role: string, copy: HeadingCopy): PartnerHeading | null {
    const says = (heading: PartnerHeading) => HEADING_WORDS[heading].some((key) => copy(key) === role.trim());
    return says('bride') ? 'bride' : says('groom') ? 'groom' : null;
}

// Says who a partner is. swaps: the other becomes the other one, unless they already are.
export function setPartnerHeading(
    sectionId: string,
    partner: SetupPartner,
    heading: PartnerHeading,
    copy: HeadingCopy,
    swaps: boolean,
): LayoutRecipe {
    return editSection(sectionId, 'coupleProfiles', ({ data }) => {
        data[partner].role = copy(heading);
        const other = data[partner === 'partnerA' ? 'partnerB' : 'partnerA'];
        const now = partnerHeading(other.role, copy);
        if (swaps && (now === heading || !other.role.trim())) other.role = copy(heading === 'bride' ? 'groom' : 'bride');
    });
}

// --- Sponsors and godparents --------------------------------------------------------------------------------------

export type SetupPeopleList = 'sponsors' | 'godparents';
export type SetupPerson = { id: string; name: string; photo?: unknown };

// The people a section lists.
export function setupPeople(section: InvitationSection | null | undefined): readonly SetupPerson[] {
    if (section?.type === 'godparents') return section.data.godparents;
    return section?.type === 'weddingSponsors' ? section.data.sponsors : [];
}

export function addPerson(sectionId: string, list: SetupPeopleList, id: string): LayoutRecipe {
    return addListItem(sectionId, list, id);
}

// Names a person, adding them when the section holds nobody by that id yet. Their photo stays.
export function namePerson(sectionId: string, list: SetupPeopleList, id: string, name: string): LayoutRecipe {
    return (draft) => {
        const section = draft.sections.find((item) => item.id === sectionId) as InvitationSection | undefined;
        if (!setupPeople(section).some((person) => person.id === id)) addPerson(sectionId, list, id)(draft);
        updateListItem(sectionId, list, id, { name })(draft);
    };
}

// Drops the people without a name or a photo. One stays when nobody has either, as a new section starts with one.
export function dropEmptyPeople(sectionId: string, list: SetupPeopleList): LayoutRecipe {
    return (draft) => {
        const people = setupPeople(draft.sections.find((item) => item.id === sectionId) as InvitationSection | undefined);
        const empty = people.filter((person) => !personHasContent(person as never));
        const dropped = empty.length < people.length ? empty : empty.slice(1);
        for (const { id } of dropped) deleteListItem(sectionId, list, id)(draft);
    };
}

// --- Lists --------------------------------------------------------------------------------------------------------

// feedCover: the graduates at the top.
export type SetupListType = 'faq' | 'accommodation' | 'feedCover';
export type SetupListItem = SectionOf<'faq' | 'accommodation'>['data']['items'][number] | Graduate;

// The section format's own limits and empty rows.
const SETUP_LISTS = { faq: EDITABLE_LISTS.faq, accommodation: EDITABLE_LISTS.stays, feedCover: EDITABLE_LISTS.coverGraduates } as const;

export const listMax = (type: SetupListType): number => SETUP_LISTS[type].max;

// The two fields each row of a list has in the wizard.
export const LIST_FIELDS = {
    faq: ['question', 'answer'],
    accommodation: ['name', 'address'],
    feedCover: ['name', 'degree'],
} as const satisfies Record<SetupListType, readonly [string, string]>;

// The path a row's text is drawn under (data-text-path).
export const setupItemPath = (type: SetupListType, id: string, field: string) => `${type === 'feedCover' ? 'graduates' : 'items'}.${id}.${field}`;

// The rows a section holds.
export function setupItems(section: InvitationSection | null | undefined): readonly SetupListItem[] {
    if (section?.type === 'feedCover') return section.data.graduates ?? [];
    return section?.type === 'faq' || section?.type === 'accommodation' ? section.data.items : [];
}

// An answer alone counts here, so a half-typed row isn't dropped while the host is on it.
export function listItemFilled(type: SetupListType, item: SetupListItem): boolean {
    if (type === 'faq') return faqItemHasContent(item as never) || Boolean((item as { answer: string }).answer.trim());
    // Fun facts have no field here, so a graduate with only those stays too.
    if (type === 'feedCover') return graduateHasContent(item as Graduate) || Boolean((item as Graduate).facts?.some((fact) => fact.trim()));
    return stayHasContent(item as never);
}

function editItems(sectionId: string, type: SetupListType, change: (items: SetupListItem[]) => SetupListItem[]): LayoutRecipe {
    return editSection(sectionId, type, (section) => {
        const own = section as unknown as InvitationSection;
        const items = change([...setupItems(own)]);
        if (own.type !== 'feedCover') (own.data as { items: SetupListItem[] }).items = items;
        // A cover without graduates has no list at all.
        else if (items.length > 0) own.data.graduates = items as Graduate[];
        else delete own.data.graduates;
    });
}

// Leaves one empty row, being filled in, and drops the others.
export function openNewItem(sectionId: string, type: SetupListType, id: string): LayoutRecipe {
    return editItems(sectionId, type, (items) => [...items.filter((item) => listItemFilled(type, item)), SETUP_LISTS[type].blank(id)]);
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
        const items = setupItems(section as InvitationSection);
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
