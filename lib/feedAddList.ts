import type { EventModuleResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { type InvitationDocument, MAX_SECTIONS } from '@/lib/invitation/document';
import type { NewSectionType } from '@/lib/invitation/newSection';
import { MULTI_INSTANCE_SECTION_TYPES } from '@/lib/invitation/sections';

// What the feed's Add section list offers, in the owner's order (KAN-293, 2026-11-26). The schedule
// is the Schedule module's tile, never a typed one; Families, the typed schedule and the schedule with icons aren't
// offered. Other section types can't be added from the feed; blocks already on a layout stay. An admin picks which of
// these each event type has (Event types, Modules). The lists per type below are for a server that doesn't say.
const BEFORE: readonly NewSectionType[] = ['date', 'countdown', 'locations', 'gallery'];
const AFTER: readonly NewSectionType[] = ['photo', 'blank'];

// One section per kind (KAN-326): the photo version, whose photos are optional. The "without photo" versions already
// on a layout stay. A wedding's parents are in the couple's section (owner, 2026-12-27).
const WEDDING: readonly NewSectionType[] = [
    'invitation',
    'coupleNames',
    'coupleProfiles',
    'weddingSponsors',
    ...BEFORE,
    'ourStoryProposal',
    'dressCode',
    'faq',
    'accommodation',
    'gift',
    'coupleContact',
    'contact',
    ...AFTER,
];
const BAPTISM: readonly NewSectionType[] = [
    'invitation',
    'baby',
    'parentsPhoto',
    'godparents',
    ...BEFORE,
    'faq',
    'accommodation',
    'gift',
    'contact',
    ...AFTER,
];
const SHOWER: readonly NewSectionType[] = ['invitation', ...BEFORE, 'faq', 'accommodation', 'gift', 'contact', ...AFTER];
// Birthday, and the types that use its list (social event, private party, reunion): no gift.
const BIRTHDAY: readonly NewSectionType[] = ['invitation', ...BEFORE, 'faq', 'accommodation', 'contact', ...AFTER];
// Graduation: the birthday list with the Graduates block (KAN-302).
const GRADUATION: readonly NewSectionType[] = ['invitation', 'graduates', ...BEFORE, 'faq', 'accommodation', 'contact', ...AFTER];

const LISTS: Record<string, readonly NewSectionType[]> = { WEDDING, BAPTISM, BABY_SHOWER: SHOWER, GENDER_REVEAL: SHOWER, GRADUATION };

// A module whose Premium tile covers a section: with the module, the section leaves the list (spec item 15).
const COVERED_BY: Partial<Record<NewSectionType, string>> = { gift: 'wishlist' };

// Every type any list holds, in the list's order: these are the Save my date blocks the feed may add.
export const FEED_ADD_TYPES: readonly NewSectionType[] = [
    'invitation',
    'coupleNames',
    'coupleProfiles',
    'weddingSponsors',
    'baby',
    'parentsPhoto',
    'godparents',
    'graduates',
    ...BEFORE,
    'ourStoryProposal',
    'dressCode',
    'faq',
    'accommodation',
    'gift',
    'coupleContact',
    'contact',
    ...AFTER,
];

// The sections an event's type has (GET /api/config), or null while that isn't known.
export type OfferedSections = readonly string[] | null;

export function offeredSections(eventType: string, offered: OfferedSections = null): readonly NewSectionType[] {
    return offered ? FEED_ADD_TYPES.filter((type) => offered.includes(type)) : (LISTS[eventType] ?? BIRTHDAY);
}

export function feedAddList(
    document: Pick<InvitationDocument, 'sections'>,
    eventType: string,
    modules: readonly EventModuleResponseDto[],
    offered: OfferedSections = null,
): NewSectionType[] {
    if (document.sections.length >= MAX_SECTIONS) return [];
    const used = new Set(document.sections.map((section) => section.type));
    return offeredSections(eventType, offered).filter((type) => {
        const covering = COVERED_BY[type];
        if (covering && isModuleAvailable([...modules], covering)) return false;
        return MULTI_INSTANCE_SECTION_TYPES.has(type) || !used.has(type);
    });
}
