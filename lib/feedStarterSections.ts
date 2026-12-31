import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { feedAddList, type OfferedSections, offeredSections } from '@/lib/feedAddList';
import type { FeedAddPlace } from '@/lib/feedEditing';
import { newFeedBlock } from '@/lib/feedLayout';
import { feedModuleSection, moduleOfBlock } from '@/lib/feedModuleBlocks';
import { PREMIUM_TILE_MODULES } from '@/lib/feedModuleTiles';
import { createSection, type NewSectionType, type SectionCopy } from '@/lib/invitation/newSection';
import { type FeedModuleKey, type InvitationSection, MULTI_INSTANCE_SECTION_TYPES, type SectionType } from '@/lib/invitation/sections';
import { hasSetupTile } from '@/lib/invitationSetup/extraPlaces';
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

// Events created from this moment on have the finished look and the setup wizard, and start with what the wizard doesn't
// ask about (owner, 2026-12-27; from 2026-12-21 until then, with every section). Move it to the release day in the
// release, so events made before it keep the page their guests already see.
export const EVERY_SECTION_SINCE = '2026-12-21T00:00:00Z';

// A module that covers a section: with it, the section isn't added (as lib/feedAddList's Add list).
const COVERED_BY: Partial<Record<NewSectionType, string>> = { gift: 'wishlist' };

// offered: the sections its type has, when the server says (lib/feedAddList).
export type StarterEvent = Pick<EventDetailResponseDto, 'eventType' | 'modules' | 'createdAt'> & { offered?: OfferedSections };

// The types a new event of this type starts with; empty for an older event or one without Save my date.
export function starterSectionTypes(event: StarterEvent): NewSectionType[] {
    const created = Date.parse(event.createdAt);
    if (Number.isNaN(created) || created < Date.parse(STARTER_SECTIONS_SINCE)) return [];
    const modules = event.modules ?? [];
    if (!isModuleAvailable(modules, SAVE_MY_DATE_MODULE_KEY)) return [];
    // This list has its own order; the type's sections only take away from it.
    const offered = event.offered ? offeredSections(event.eventType, event.offered) : null;
    return (LISTS[event.eventType] ?? BIRTHDAY).filter((type) => {
        if (offered && !offered.includes(type)) return false;
        const covering = COVERED_BY[type];
        return !(covering && isModuleAvailable(modules, covering));
    });
}

// A new event's sections in the order of the original ready-to-publish invitations (owner, 2026-12-22), RSVP and the tools'
// blocks among them. An event skips the ones its type doesn't offer or it has no tool for. Left out, still in the Add
// list: the couple's names (the title says them), the gallery tool's block, and a wedding's second contact. The setup
// wizard adds what the host picks in the same order.
type ReadyStep = NewSectionType | 'feedRsvp' | { module: FeedModuleKey };
const READY_ORDER: readonly ReadyStep[] = [
    'invitation',
    'baby',
    'graduates',
    'date',
    'countdown',
    'locations',
    'coupleProfiles',
    'parentsPhoto',
    'godparents',
    'gallery',
    'weddingSponsors',
    'ourStoryProposal',
    'dressCode',
    { module: 'schedule' },
    'feedRsvp',
    'accommodation',
    'faq',
    'gift',
    { module: 'wishlist' },
    { module: 'wishbook' },
    { module: 'he_or_she' },
    { module: 'quiz_polls' },
    'coupleContact',
    'contact',
];

const kindOf = (section: InvitationSection): string => moduleOfBlock(section) ?? section.type;
const READY_KINDS: readonly string[] = READY_ORDER.map((step) => (typeof step === 'object' ? step.module : step));

// Where a section added later goes in that order: after the nearest one before it that is there. null: at the end.
export function readyPlace(sections: readonly InvitationSection[], section: InvitationSection): FeedAddPlace {
    const before = READY_KINDS.slice(0, Math.max(0, READY_KINDS.indexOf(kindOf(section))));
    const nearest = before.findLast((kind) => sections.some((item) => kindOf(item) === kind));
    const after = sections.findLast((item) => kindOf(item) === nearest);
    return after ? { after: after.id } : null;
}

// A new event's invitation looks ready from the start: Save my date, created at or after EVERY_SECTION_SINCE. The one
// question every part of the finished look asks (docs/superpowers/specs/2026-12-22-finished-look-design.md).
export function isReadyInvitation(event: Pick<StarterEvent, 'modules' | 'createdAt'>): boolean {
    return isModuleAvailable(event.modules ?? [], SAVE_MY_DATE_MODULE_KEY) && isNewEvent(event.createdAt);
}

export function isNewEvent(createdAt: string | null | undefined): boolean {
    return Date.parse(createdAt ?? '') >= Date.parse(EVERY_SECTION_SINCE);
}

function readySections(event: StarterEvent, text: SectionCopy): InvitationSection[] {
    const modules = event.modules ?? [];
    const offered = new Set<SectionType>(feedAddList({ sections: [] }, event.eventType, modules, event.offered));
    if (offered.has('coupleContact')) offered.delete('contact');
    return READY_ORDER.flatMap((step): InvitationSection[] => {
        if (typeof step === 'object') return isModuleAvailable(modules, step.module) ? [toolBlock(step.module)] : [];
        if (step === 'feedRsvp') return [newFeedBlock(step)];
        return offered.has(step) ? [startSection(step, event.eventType, text)] : [];
    });
}

function toolBlock(module: FeedModuleKey): InvitationSection {
    return feedModuleSection(module, () => `feed-start-module-${module}`);
}

// The dress code starts with no colours: the host picks them, and guests see none until then. The date starts in the
// layout of the default look (KAN-346); a Save my date theme brings its own.
function startSection(type: NewSectionType, eventType: string, text: SectionCopy): InvitationSection {
    const section = createSection(type, eventType, starterIds(type), text);
    if (section.type === 'date') return { ...section, data: { ...section.data, displayStyle: 'editorial' } };
    return section.type === 'dressCode' ? { ...section, data: { ...section.data, colors: [] } } : section;
}

// Every section the feed can hold for the event: its type's Add list without Photo and Blank, which can be added many
// times, then a block for each tool the event has. RSVP is one of the feed's own blocks (defaultFeedLayout), last.
// Empty without Save my date. Edit mode opens on it for an older event whose layout was never saved. A new event's are
// in their own order, RSVP among them.
export function everySection(event: StarterEvent, text: SectionCopy): InvitationSection[] {
    const modules = event.modules ?? [];
    if (!isModuleAvailable(modules, SAVE_MY_DATE_MODULE_KEY)) return [];
    if (isReadyInvitation(event)) return readySections(event, text);
    const types = feedAddList({ sections: [] }, event.eventType, modules, event.offered).filter((type) => !MULTI_INSTANCE_SECTION_TYPES.has(type));
    const tools = PREMIUM_TILE_MODULES.filter((module): module is FeedModuleKey => module !== 'rsvp' && isModuleAvailable(modules, module));
    return [
        ...types.map((type) => createSection(type, event.eventType, starterIds(type), text)),
        ...tools.map(toolBlock),
    ];
}

// The starting sections, shown: on a new event the ones its setup wizard has no tile for, and RSVP, which it ticks from the
// start; the host adds the rest there or with + (owner, 2026-12-27). An older event has the short list. Their ids are
// fixed, so the default layout reads the same on every render until the host's first save keeps it. Their headings are
// in the host's language (`text`); nothing else is filled in (KAN-294).
export function starterSections(event: StarterEvent, text: SectionCopy): InvitationSection[] {
    if (isNewEvent(event.createdAt)) {
        return everySection(event, text).filter((section) => section.type === 'feedRsvp' || !hasSetupTile(section, event.eventType));
    }
    return starterSectionTypes(event).map((type) => createSection(type, event.eventType, starterIds(type), text));
}

function starterIds(type: NewSectionType): () => string {
    let next = 0;
    return () => (next++ === 0 ? `feed-start-${type}` : `feed-start-${type}-${next - 1}`);
}
