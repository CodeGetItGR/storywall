import type { Draft } from 'immer';

import type { EventModuleResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { appendFeedSection, setFeedBlockVisible } from '@/lib/feedEditing';
import { newFeedBlock } from '@/lib/feedLayout';
import { feedModuleSection, moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { InvitationDocument } from '@/lib/invitation/document';
import { sameDocument } from '@/lib/invitation/drafts';
import { createSection, type NewSectionType, type SectionCopy } from '@/lib/invitation/newSection';
import { dressCodeIsEmpty, holdsOnlyHeadings } from '@/lib/invitation/sectionContent';
import type { FeedModuleKey, InvitationSection, SectionType } from '@/lib/invitation/sections';
import { isCouple, type SetupExtraId } from '@/lib/invitationSetup/config';

// Where each extra of the setup wizard lives in the invitation: a section, or a tool's block on an event that has the
// tool. The wizard only shows, hides and fills these; it never deletes or moves anything.

type ExtraPlace = {
    // The first is the one the wizard's form fills in and adds. The others are older or themed kinds a saved
    // invitation may hold instead: they count as the extra, and are only shown or hidden.
    types: readonly [SectionType, ...SectionType[]];
    // Its block stands in for the section on an event with the tool.
    module?: FeedModuleKey;
};

const PLACES: Record<SetupExtraId, ExtraPlace> = {
    rsvp: { types: ['feedRsvp'] },
    program: { types: ['program', 'programIcons'], module: 'schedule' },
    contact: { types: ['coupleContact', 'contact'] },
    couple: { types: ['coupleProfiles', 'coupleProfilesSimple'] },
    parents: { types: ['parentsPhoto', 'parentsSimple', 'parents'] },
    sponsors: { types: ['weddingSponsors', 'weddingSponsorsSimple'] },
    godparents: { types: ['godparents'] },
    stay: { types: ['accommodation'] },
    gift: { types: ['gift'], module: 'wishlist' },
    dressCode: { types: ['dressCode'] },
    story: { types: ['ourStoryProposal'] },
    gallery: { types: ['gallery'] },
    faq: { types: ['faq'] },
};

const ONE_CONTACT: ExtraPlace = { types: ['contact'] };

// A couple has a contact each, any other event has one.
function placeOf(id: SetupExtraId, eventType: string): ExtraPlace {
    return id === 'contact' && !isCouple(eventType) ? ONE_CONTACT : PLACES[id];
}

// Where the wizard works: the event's type and tools, and the host's language for a new section's headings.
export type SetupContext = { eventType: string; modules: readonly EventModuleResponseDto[]; copy: SectionCopy };
type PlaceContext = Pick<SetupContext, 'eventType' | 'modules'>;

type DocumentDraft = Draft<InvitationDocument>;
export type LayoutRecipe = (draft: DocumentDraft) => void;

const has = (modules: readonly EventModuleResponseDto[], key: string) => isModuleAvailable([...modules], key);

// The tool whose block stands for the extra on this event, if any.
export function extraModule(id: SetupExtraId, { eventType, modules }: PlaceContext): FeedModuleKey | null {
    const { module } = placeOf(id, eventType);
    return module && has(modules, module) ? module : null;
}

// Every section that stands for the extra, the tool's block first, then by the order of its types.
export function extraSections(document: InvitationDocument, id: SetupExtraId, context: PlaceContext): InvitationSection[] {
    const tool = extraModule(id, context);
    const blocks = tool ? document.sections.filter((section) => moduleOfBlock(section) === tool) : [];
    return [...blocks, ...placeOf(id, context.eventType).types.flatMap((type) => document.sections.filter((section) => section.type === type))];
}

// Whether the event can have the extra at all: RSVP and the schedule need their tool.
export function isExtraAvailable(document: InvitationDocument, id: SetupExtraId, context: PlaceContext): boolean {
    if (id === 'rsvp') return has(context.modules, 'rsvp');
    if (id === 'program') return extraModule(id, context) !== null || extraSections(document, id, context).length > 0;
    return true;
}

// The section the extra's form fills in: null when it isn't there yet, or the tool holds it.
export function extraFormSection<T extends SectionType>(document: InvitationDocument, type: T): Extract<InvitationSection, { type: T }> | null {
    const found = document.sections.find((section) => section.type === type);
    return (found as Extract<InvitationSection, { type: T }> | undefined) ?? null;
}

// Only shown and hidden: the schedule, whose stops are the event's own, and an invitation that holds just an older
// kind of the section, which the form would add a second of.
export function isToggleOnly(document: InvitationDocument, id: SetupExtraId, context: PlaceContext): boolean {
    if (id === 'program') return true;
    if (extraModule(id, context)) return false;
    const sections = extraSections(document, id, context);
    return sections.length > 0 && !sections.some((section) => section.type === placeOf(id, context.eventType).types[0]);
}

// --- What is ticked -----------------------------------------------------------------------------------------------

// A new section's content, but for its rows' ids.
function isUntouched(section: InvitationSection, { eventType, copy }: SetupContext): boolean {
    return sameDocument(section.data, createSection(section.type as NewSectionType, eventType, () => '', copy).data);
}

export type SetupFacts = {
    // Gone through to the end before: what is shown is what the host chose.
    finished: boolean;
    // The schedule has stops besides the ceremony and the reception, which every wizard fills in.
    hasOwnStops: boolean;
    hasGiftAccount: boolean;
};

function hasContent(section: InvitationSection, context: SetupContext, facts: SetupFacts): boolean {
    const tool = moduleOfBlock(section);
    if (tool === 'schedule') return facts.hasOwnStops;
    if (tool === 'wishlist') return facts.hasGiftAccount;
    if (section.type === 'gallery') return section.data.images.length > 0;
    if (section.type === 'dressCode') return !dressCodeIsEmpty(section) && !isUntouched(section, context);
    return !holdsOnlyHeadings(section);
}

// What the grid starts with: what guests already see. RSVP is on from the start.
export function tickedExtras(document: InvitationDocument, ids: readonly SetupExtraId[], context: SetupContext, facts: SetupFacts): SetupExtraId[] {
    return ids.filter(
        (id) =>
            isExtraAvailable(document, id, context) &&
            extraSections(document, id, context).some((section) => section.visible && (facts.finished || id === 'rsvp' || hasContent(section, context, facts))),
    );
}

// --- Ticking ------------------------------------------------------------------------------------------------------

function newExtraSection(id: SetupExtraId, context: SetupContext): InvitationSection {
    if (id === 'rsvp') return newFeedBlock('feedRsvp');
    const tool = extraModule(id, context);
    if (tool) return feedModuleSection(tool);
    return createSection(placeOf(id, context.eventType).types[0] as NewSectionType, context.eventType, undefined, context.copy);
}

// Shows the extra: its own section, else an older kind the invitation holds, else a new one after the others. The dress
// code starts without the sample colours, so guests only see the ones the host taps.
export function showExtra(id: SetupExtraId, context: SetupContext): LayoutRecipe {
    return (draft) => {
        const document = draft as InvitationDocument;
        const sections = extraSections(document, id, context);
        const [first] = sections;
        if (first) setFeedBlockVisible(first.id, true)(draft);
        else appendFeedSection(newExtraSection(id, context), { rsvpMoves: true })(draft);
        const dress = id === 'dressCode' ? draft.sections.find((section) => section.type === 'dressCode') : undefined;
        if (dress?.type === 'dressCode' && isUntouched(dress as InvitationSection, context)) dress.data.colors = [];
    };
}

// Hides everything that stands for the extras, keeping what is in them.
export function hideExtras(ids: readonly SetupExtraId[], context: PlaceContext): LayoutRecipe {
    return (draft) => {
        for (const id of ids) {
            for (const section of extraSections(draft as InvitationDocument, id, context)) {
                if (section.visible) setFeedBlockVisible(section.id, false)(draft);
            }
        }
    };
}

// --- The partners' names in the sections --------------------------------------------------------------------------

type Names = readonly [string, string];

// The name to write over a value: only when the host hasn't typed something of their own there.
function named(value: string, starting: string, previous: string, name: string): string {
    const now = value.trim();
    const free = now === '' || now === starting.trim() || (previous.trim() !== '' && now === previous.trim());
    return free && name.trim() ? name.trim() : value;
}

const cleared = (value: string, ...starting: string[]) => (starting.includes(value.trim()) ? '' : value);

// Who each partner of a couple is, in the sections that name them: the contacts, the parents' sides, and the couple's photos. A
// couple's section without a photo gets no name, which alone would show it to guests; with one, it loses the starting
// roles and headings, which don't say who is who. withoutPhotos: named all the same, for the wizard's own picture.
export function setPartnerNames(
    previous: Names,
    names: Names,
    { eventType, copy }: Pick<SetupContext, 'eventType' | 'copy'>,
    { withoutPhotos = false } = {},
): LayoutRecipe {
    return (draft) => {
        if (!isCouple(eventType)) return;
        for (const section of draft.sections) {
            if (section.type === 'coupleContact') {
                const { partnerA, partnerB } = section.data;
                partnerA.name = named(partnerA.name, copy('coupleContactBride'), previous[0], names[0]);
                partnerB.name = named(partnerB.name, copy('coupleContactGroom'), previous[1], names[1]);
            } else if (section.type === 'parentsPhoto') {
                const { parentA, parentB } = section.data;
                parentA.label = named(parentA.label, copy('bride'), previous[0], names[0]);
                parentB.label = named(parentB.label, copy('groom'), previous[1], names[1]);
            } else if (section.type === 'coupleProfiles' && (withoutPhotos || section.data.partnerA.photo || section.data.partnerB.photo)) {
                [section.data.partnerA, section.data.partnerB].forEach((partner, index) => {
                    partner.name = named(partner.name, '', previous[index], names[index]);
                    partner.role = cleared(partner.role, copy('groom'), copy('bride'));
                    if (!partner.familyNames.trim()) partner.familyLabel = cleared(partner.familyLabel, copy('family'));
                });
            }
        }
    };
}
