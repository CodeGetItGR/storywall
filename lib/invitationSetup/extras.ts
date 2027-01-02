import { current, type Draft, produce } from 'immer';

import type { EventModuleResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { feedAddList, type OfferedSections } from '@/lib/feedAddList';
import { deleteFeedBlock, insertFeedSection, setFeedBlockVisible } from '@/lib/feedEditing';
import { newFeedBlock } from '@/lib/feedLayout';
import { feedModuleSection, moduleOfBlock } from '@/lib/feedModuleBlocks';
import { readyPlace } from '@/lib/feedStarterSections';
import type { FeedThemeSwitchTarget } from '@/lib/feedThemes';
import { themedSection } from '@/lib/feedThemeSection';
import type { InvitationDocument } from '@/lib/invitation/document';
import { sameDocument } from '@/lib/invitation/drafts';
import { createSection, type NewSectionType, type SectionCopy } from '@/lib/invitation/newSection';
import { dressCodeIsEmpty, holdsOnlyHeadings } from '@/lib/invitation/sectionContent';
import type { FeedModuleKey, InvitationSection, SectionType } from '@/lib/invitation/sections';
import { isCouple, type SetupExtraId } from '@/lib/invitationSetup/config';
import { readNames } from '@/lib/invitationSetup/eventValues';
import { placeOf } from '@/lib/invitationSetup/extraPlaces';

// The setup wizard's extras in the invitation: which there are, which are ticked, and what a tick adds or takes out.

// Where the wizard works: the event's type and tools, and the host's language for a new section's headings.
// offered: the sections its type has, when the server says (lib/feedAddList).
export type SetupContext = { eventType: string; modules: readonly EventModuleResponseDto[]; offered?: OfferedSections; copy: SectionCopy };
type PlaceContext = Pick<SetupContext, 'eventType' | 'modules' | 'offered'>;

type DocumentDraft = Draft<InvitationDocument>;
export type LayoutRecipe = (draft: DocumentDraft) => void;

type Names = readonly [string, string];

// Save my date events only, where RSVP is one of the host's blocks.
const HOST_BLOCKS = { rsvpMoves: true };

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
    return [
        ...blocks,
        ...placeOf(id, context.eventType, context.offered).types.flatMap((type) => document.sections.filter((section) => section.type === type)),
    ];
}

// Whether the event can have the extra at all: it has its tool, its type is offered the section, or the invitation holds it.
export function isExtraAvailable(document: InvitationDocument, id: SetupExtraId, context: PlaceContext): boolean {
    if (id === 'rsvp') return has(context.modules, 'rsvp');
    if (extraModule(id, context) || extraSections(document, id, context).length > 0) return true;
    const offered: readonly SectionType[] = feedAddList({ sections: [] }, context.eventType, context.modules, context.offered);
    return placeOf(id, context.eventType, context.offered).types.some((type) => offered.includes(type));
}

// The section the extra's form fills in: null when it isn't there yet, or the tool holds it.
export function extraFormSection<T extends SectionType>(document: InvitationDocument, type: T): Extract<InvitationSection, { type: T }> | null {
    const found = document.sections.find((section) => section.type === type);
    return (found as Extract<InvitationSection, { type: T }> | undefined) ?? null;
}

// Only comes and goes: the schedule, whose stops are the event's own, a tool guests fill in, and an invitation that holds
// just an older kind of the section, which the form would add a second of.
export function isToggleOnly(document: InvitationDocument, id: SetupExtraId, context: PlaceContext): boolean {
    if (id === 'program' || placeOf(id, context.eventType, context.offered).types.length === 0) return true;
    if (extraModule(id, context)) return false;
    const sections = extraSections(document, id, context);
    return sections.length > 0 && !sections.some((section) => section.type === placeOf(id, context.eventType, context.offered).types[0]);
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
    return tool !== null || holdsContent(section, context);
}

// What a section itself holds besides its headings.
function holdsContent(section: InvitationSection, context: SetupContext): boolean {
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
    return createSection(placeOf(id, context.eventType, context.offered).types[0] as NewSectionType, context.eventType, undefined, context.copy);
}

// Shows the extra: its own section, else an older kind the invitation holds, else a new one, in the order a new event's
// have and the theme's look. The dress code starts without the sample colours, so guests only see the ones the host taps.
export function showExtra(id: SetupExtraId, context: SetupContext, theme: FeedThemeSwitchTarget | null = null): LayoutRecipe {
    return (draft) => {
        const document = current(draft) as InvitationDocument;
        const [first] = extraSections(document, id, context);
        if (first) setFeedBlockVisible(first.id, true)(draft);
        else {
            const section = themedSection(newExtraSection(id, context), document, theme);
            insertFeedSection(section, readyPlace(document.sections, section), HOST_BLOCKS)(draft);
        }
        const dress = id === 'dressCode' ? draft.sections.find((section) => section.type === 'dressCode') : undefined;
        if (dress?.type === 'dressCode' && isUntouched(dress as InvitationSection, context)) dress.data.colors = [];
    };
}

// Takes everything that stands for the extras out of the invitation: the host adds one later with + (owner, 2026-12-27).
// keeps: the sections to hide instead, with what is in them.
export function dropExtras(ids: readonly SetupExtraId[], context: PlaceContext, keeps: (section: InvitationSection) => boolean): LayoutRecipe {
    return (draft) => {
        for (const id of ids) {
            for (const section of extraSections(draft as InvitationDocument, id, context)) {
                if (keeps(section)) setFeedBlockVisible(section.id, false)(draft);
                else deleteFeedBlock(section.id, HOST_BLOCKS)(draft);
            }
        }
    };
}

// Takes a tool's blocks out: they hold nothing of the host's.
export function dropToolBlocks(module: FeedModuleKey): LayoutRecipe {
    return (draft) => {
        const blocks = (draft.sections as InvitationSection[]).filter((section) => moduleOfBlock(section) === module);
        for (const { id } of blocks) deleteFeedBlock(id, HOST_BLOCKS)(draft);
    };
}

// Whether taking the section out would lose something the host wrote. RSVP and a tool's block hold nothing themselves,
// and the couple's names come from the event.
export function holdsHostWork(section: InvitationSection, context: SetupContext, names: Names): boolean {
    if (section.type === 'feedRsvp' || section.type === 'feedModule') return false;
    const own = produce(section, (draft) => {
        if (draft.type !== 'coupleProfiles') return;
        for (const partner of [draft.data.partnerA, draft.data.partnerB]) {
            if (names.some((name) => name.trim() === partner.name.trim())) partner.name = '';
        }
    });
    return holdsContent(own, context);
}

// --- The partners' names in the sections --------------------------------------------------------------------------

// The name to write over a value: only when the host hasn't typed something of their own there.
function named(value: string, starting: string, previous: string, name: string): string {
    const now = value.trim();
    const free = now === '' || now === starting.trim() || (previous.trim() !== '' && now === previous.trim());
    return free && name.trim() ? name.trim() : value;
}

// Who each partner of a couple is, in the sections that name them: the contacts, the couple's own, and an older
// invitation's parents. couple: the host picked the couple's section. Otherwise one with neither a photo nor a name stays
// without, as a name alone would show it to guests.
export function setPartnerNames(
    previous: Names,
    names: Names,
    { eventType, copy }: Pick<SetupContext, 'eventType' | 'copy'>,
    { couple = false } = {},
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
            } else if (section.type === 'coupleProfiles') {
                const partners = [section.data.partnerA, section.data.partnerB];
                if (!couple && !partners.some((partner) => partner.photo || partner.name.trim())) continue;
                partners.forEach((partner, index) => {
                    partner.name = named(partner.name, '', previous[index], names[index]);
                });
            }
        }
    };
}

// A section added outside the wizard, with the partners' names in it when the event's title is two names.
export function withPartnerNames(section: InvitationSection, event: Parameters<typeof readNames>[0], copy: SectionCopy): InvitationSection {
    const names = readNames(event);
    if (!names.every(Boolean)) return section;
    const alone = { sections: [section] } as unknown as InvitationDocument;
    return produce(alone, setPartnerNames(['', ''], names, { eventType: event.eventType, copy }, { couple: true })).sections[0];
}
