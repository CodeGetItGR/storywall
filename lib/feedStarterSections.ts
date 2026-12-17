import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { createSection, type NewSectionType, type SectionCopy } from '@/lib/invitation/newSection';
import type { InvitationSection } from '@/lib/invitation/sections';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

// The sections a new Save my date event's feed starts with, per event type, in the owner's order (KAN-295), shown from
// the start so the host sees something (owner, 2026-12-17; until then hidden until the host turned each on). Guests see
// only those with something to show (lib/invitation/gallery isEmptyForGuests). Graduation: the birthday list with Graduates after the invitation (owner,
// 2026-11-30). Events created before STARTER_SECTIONS_SINCE keep the plain default.
const BIRTHDAY: readonly NewSectionType[] = ['invitation', 'date', 'countdown', 'gallery', 'contact'];

const LISTS: Record<string, readonly NewSectionType[]> = {
    WEDDING: ['invitation', 'date', 'countdown', 'locations', 'gallery', 'contact'],
    BAPTISM: ['baby', 'parentsPhoto', 'godparents', 'invitation', 'date', 'countdown', 'locations', 'gift', 'contact'],
    BABY_SHOWER: ['invitation', 'date', 'gift', 'gallery', 'contact'],
    GRADUATION: ['invitation', 'graduates', 'date', 'countdown', 'gallery', 'contact'],
    BIRTHDAY,
    SOCIAL_EVENT: BIRTHDAY,
    PRIVATE_PARTY: BIRTHDAY,
    REUNION: BIRTHDAY,
    GENDER_REVEAL: BIRTHDAY,
};

// Events created from this moment on are new (owner, 2026-11-30: "created after release").
export const STARTER_SECTIONS_SINCE = '2026-11-30T00:00:00Z';

// A module that covers a section: with it, the section isn't added (as lib/feedAddList's Add list).
const COVERED_BY: Partial<Record<NewSectionType, string>> = { gift: 'wishlist' };

export type StarterEvent = Pick<EventDetailResponseDto, 'eventType' | 'modules' | 'createdAt'>;

// The types a new event of this type starts with; empty for an older event or one without Save my date.
export function starterSectionTypes(event: StarterEvent): NewSectionType[] {
    const created = Date.parse(event.createdAt);
    if (Number.isNaN(created) || created < Date.parse(STARTER_SECTIONS_SINCE)) return [];
    const modules = event.modules ?? [];
    if (!isModuleAvailable(modules, SAVE_MY_DATE_MODULE_KEY)) return [];
    return (LISTS[event.eventType] ?? BIRTHDAY).filter((type) => {
        const covering = COVERED_BY[type];
        return !(covering && isModuleAvailable(modules, covering));
    });
}

// The starting sections, shown. Their ids are fixed, so the default layout reads the same on every render until the
// host's first save keeps it. Their headings are in the host's language (`text`); nothing else is filled in (KAN-294).
export function starterSections(event: StarterEvent, text: SectionCopy): InvitationSection[] {
    return starterSectionTypes(event).map((type) => createSection(type, event.eventType, starterIds(type), text));
}

function starterIds(type: NewSectionType): () => string {
    let next = 0;
    return () => (next++ === 0 ? `feed-start-${type}` : `feed-start-${type}-${next - 1}`);
}
