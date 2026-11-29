import { arrayMove } from '@dnd-kit/sortable';
import type { Draft } from 'immer';

import { type Graduate, GRADUATE_MAX_FACTS, type InvitationSection, type SectionType } from '@/lib/invitation/sections';
import { type DocumentRecipe, editSection, type SectionData } from '@/lib/invitation/sectionSettings';

// The lists a host edits row by row in the section settings (old list panels): each
// lives under one key of its section's data and holds items with an id of their own.
// An optional list (the cover's graduates) starts when its first item is added.
type ListOf<T extends SectionType, K extends keyof SectionData<T>> = { type: T; key: K; max: number; blank: (id: string) => Item<T, K> };
type Item<T extends SectionType, K extends keyof SectionData<T>> = NonNullable<SectionData<T>[K]> extends readonly (infer I)[] ? I : never;

export const EDITABLE_LISTS = {
    faq: { type: 'faq', key: 'items', max: 50, blank: (id) => ({ id, question: '', answer: '' }) } satisfies ListOf<'faq', 'items'>,
    stays: {
        type: 'accommodation',
        key: 'items',
        max: 30,
        blank: (id) => ({ id, name: '', address: '', phone: '', email: '', website: '', mapUrl: '' }),
    } satisfies ListOf<'accommodation', 'items'>,
    godparents: { type: 'godparents', key: 'godparents', max: 20, blank: (id) => ({ id, name: '' }) } satisfies ListOf<'godparents', 'godparents'>,
    sponsors: { type: 'weddingSponsors', key: 'sponsors', max: 20, blank: (id) => ({ id, name: '' }) } satisfies ListOf<'weddingSponsors', 'sponsors'>,
    graduates: {
        type: 'graduates',
        key: 'graduates',
        max: 10,
        blank: (id) => ({ id, name: '', degree: '', university: '' }),
    } satisfies ListOf<'graduates', 'graduates'>,
    // The one list of graduates, on the feed's cover block (KAN-306).
    coverGraduates: {
        type: 'feedCover',
        key: 'graduates',
        max: 10,
        // Typed as a whole graduate, so the list's items carry their photo and fun facts.
        blank: (id): Graduate => ({ id, name: '', degree: '', university: '' }),
    } satisfies ListOf<'feedCover', 'graduates'>,
    parentsGodparents: { type: 'parentsSimple', key: 'godparents', max: 20, blank: (id) => ({ id, name: '' }) } satisfies ListOf<
        'parentsSimple',
        'godparents'
    >,
} as const;

export type EditableList = keyof typeof EDITABLE_LISTS;
export type ListItem<L extends EditableList> = ReturnType<(typeof EDITABLE_LISTS)[L]['blank']>;
export type ListItemPatch<L extends EditableList> = Partial<Omit<ListItem<L>, 'id'>>;

// The items of one list in a section (none yet for a list it doesn't hold), or null when the section isn't of the list's type.
export function listItems<L extends EditableList>(section: InvitationSection, list: L): readonly ListItem<L>[] | null {
    const { type, key } = EDITABLE_LISTS[list];
    if (section.type !== type) return null;
    return (section.data as unknown as Record<string, ListItem<L>[] | undefined>)[key] ?? [];
}

function editList(sectionId: string, list: EditableList, change: (items: Draft<{ id: string }>[], section: Draft<InvitationSection>) => void): DocumentRecipe {
    const { type, key } = EDITABLE_LISTS[list];
    return editSection(sectionId, (section) => {
        if (section.type !== type) return;
        const data = section.data as unknown as Record<string, Draft<{ id: string }>[] | undefined>;
        // A missing list is only written once an item lands in it, so a no-op edit stays a no-op.
        const items = data[key] ?? [];
        change(items, section);
        if (!data[key] && items.length > 0) data[key] = items;
    });
}

// A new empty item at the end; `itemId` is made by the caller so it can be opened next.
export function addListItem(sectionId: string, list: EditableList, itemId: string): DocumentRecipe {
    const { max, blank } = EDITABLE_LISTS[list];
    return editList(sectionId, list, (items) => {
        if (items.length < max) items.push(blank(itemId));
    });
}

export function updateListItem<L extends EditableList>(sectionId: string, list: L, itemId: string, patch: ListItemPatch<L>): DocumentRecipe {
    return editList(sectionId, list, (items) => {
        const item = items.find((entry) => entry.id === itemId);
        if (item) Object.assign(item, patch);
    });
}

// Removes an item and the text styles kept under it.
export function deleteListItem(sectionId: string, list: EditableList, itemId: string): DocumentRecipe {
    const prefix = `${EDITABLE_LISTS[list].key}.${itemId}.`;
    return editList(sectionId, list, (items, section) => {
        const index = items.findIndex((item) => item.id === itemId);
        if (index === -1) return;
        items.splice(index, 1);
        for (const path of Object.keys(section.textStyles)) {
            if (path.startsWith(prefix)) delete section.textStyles[path];
        }
    });
}

// The items with one moved to where another one is, or null when either is missing.
export function moveById<T extends { id: string }>(items: T[], itemId: string, overId: string): T[] | null {
    const from = items.findIndex((item) => item.id === itemId);
    const to = items.findIndex((item) => item.id === overId);
    return from === -1 || to === -1 || from === to ? null : arrayMove(items, from, to);
}

// Moves an item to where another one is, as a drag drops it.
export function moveListItem(sectionId: string, list: EditableList, itemId: string, overId: string): DocumentRecipe {
    const { type, key } = EDITABLE_LISTS[list];
    return editSection(sectionId, (section) => {
        if (section.type !== type) return;
        const data = section.data as unknown as Record<string, Draft<{ id: string }>[] | undefined>;
        const moved = moveById(data[key] ?? [], itemId, overId);
        if (moved) data[key] = moved;
    });
}

export function canAddListItem(section: InvitationSection, list: EditableList): boolean {
    const items = listItems(section, list);
    return items !== null && items.length < EDITABLE_LISTS[list].max;
}

// A graduate's fun facts (KAN-306), on any section whose data lists graduates.
function editGraduate(sectionId: string, graduateId: string, change: (graduate: Draft<Graduate>) => void): DocumentRecipe {
    return editSection(sectionId, (section) => {
        const { graduates } = section.data as { graduates?: Draft<Graduate>[] };
        const graduate = Array.isArray(graduates) ? graduates.find((entry) => entry.id === graduateId) : undefined;
        if (graduate) change(graduate);
    });
}

// An empty fun fact at the end, up to three.
export function addGraduateFact(sectionId: string, graduateId: string): DocumentRecipe {
    return editGraduate(sectionId, graduateId, (graduate) => {
        const facts = (graduate.facts ??= []);
        if (facts.length < GRADUATE_MAX_FACTS) facts.push('');
    });
}

export function setGraduateFact(sectionId: string, graduateId: string, index: number, text: string): DocumentRecipe {
    return editGraduate(sectionId, graduateId, (graduate) => {
        if (graduate.facts && index >= 0 && index < graduate.facts.length) graduate.facts[index] = text;
    });
}

// Removes one fun fact; the last one takes the list with it.
export function removeGraduateFact(sectionId: string, graduateId: string, index: number): DocumentRecipe {
    return editGraduate(sectionId, graduateId, (graduate) => {
        if (!graduate.facts || index < 0 || index >= graduate.facts.length) return;
        graduate.facts.splice(index, 1);
        if (graduate.facts.length === 0) delete graduate.facts;
    });
}
