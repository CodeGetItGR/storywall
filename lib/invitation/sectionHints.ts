import { type EventKind, eventKind, type SectionTextKey } from '@/lib/invitation/newSection';
import type { InvitationSection } from '@/lib/invitation/sections';

// The grey hints the host sees in a section's empty fields (KAN-294). Only what was sample data once (names, numbers,
// places, sample rows, the invitation's wording) gets one; headings are real text. Guests never see a hint: the
// renderer draws one only while the host edits (RenderContext.hint).

// A key under SectionStart.hints in messages, one of the words a new section starts with (SectionStart.text), or a time,
// which reads the same in every language.
export type SectionHint = { key: string } | { text: SectionTextKey } | { time: string };

// The host's hint for one field, or undefined.
export type SectionHinter = (section: InvitationSection, path: string) => string | undefined;

type ProgramRow = { time: string; label: string; description?: string };

// The rows a new schedule starts with, as hints, in the order the old sample rows had (owner, 2026-11-30).
const PROGRAM_HINTS: Record<EventKind, readonly ProgramRow[]> = {
    wedding: [
        { time: '16:30', label: 'weddingCeremony' },
        { time: '18:30', label: 'reception' },
        { time: '20:00', label: 'dancing' },
    ],
    baptism: [
        { time: '11:00', label: 'baptismCeremony' },
        { time: '12:00', label: 'reception' },
    ],
    other: [{ time: '18:00', label: 'eventStarts' }],
};

const PROGRAM_ICON_HINTS: Record<EventKind, readonly ProgramRow[]> = {
    baptism: [
        { time: '11:00', label: 'sacrament', description: 'church' },
        { time: '12:30', label: 'welcome', description: 'welcomingGuests' },
        { time: '13:00', label: 'lunch', description: 'atReception' },
        { time: '15:00', label: 'cake', description: 'dessert' },
        { time: '16:00', label: 'party', description: 'timeToParty' },
    ],
    wedding: [
        { time: '17:00', label: 'ceremony', description: 'church' },
        { time: '18:30', label: 'welcomeDrink', description: 'welcomingGuests' },
        { time: '20:00', label: 'reception', description: 'atReception' },
        { time: '22:00', label: 'firstDance', description: 'firstSong' },
        { time: '23:00', label: 'partyTime', description: 'timeToParty' },
    ],
    other: [
        { time: '18:00', label: 'start', description: 'welcomingGuests' },
        { time: '20:00', label: 'mainMoment' },
        { time: '22:00', label: 'party', description: 'timeToParty' },
    ],
};

const FAQ_HINTS: readonly { question: string; answer: string }[] = [
    { question: 'faqQuestion1', answer: 'faqAnswer1' },
    { question: 'faqQuestion2', answer: 'faqAnswer2' },
];

const INVITATION_HINTS: Record<EventKind, string> = { wedding: 'invitationWedding', baptism: 'invitationBaptism', other: 'invitationOther' };

// The same hint for a field wherever it sits: a partner's, a list item's (the path's last segment).
const FIELD_HINTS: Partial<Record<InvitationSection['type'], Readonly<Record<string, string>>>> = {
    contact: { phone: 'phone', sms: 'phone' },
    coupleContact: { phone: 'phone', sms: 'phone' },
    gift: { accountHolder: 'accountHolder', bank: 'bank', iban: 'iban' },
    baby: { babyName: 'babyName', babyMessage: 'babyMessage' },
    parentsPhoto: { name: 'fullName' },
    godparents: { name: 'fullName' },
    weddingSponsors: { name: 'fullName' },
    parentsSimple: { parentAName: 'fullName', parentBName: 'fullName', name: 'fullName' },
    parents: { parents: 'names', godparents: 'names' },
    locations: {
        ceremony: 'venueName',
        reception: 'venueName',
        welcome: 'venueName',
        ceremonyAddress: 'address',
        receptionAddress: 'address',
        welcomeAddress: 'address',
        note: 'receptionNote',
    },
    rsvp: { deadline: 'rsvpDeadline' },
    accommodation: { name: 'placeName', address: 'address', phone: 'phone', email: 'email' },
    coupleNames: { partnerAName: 'name', partnerBName: 'name' },
    coupleProfiles: { name: 'fullName', familyNames: 'parentsNames' },
    coupleProfilesSimple: { name: 'fullName', familyNames: 'parentsNames' },
    weddingSponsorsSimple: { sponsorsNames: 'sponsorsList' },
    ourStoryProposal: { block1Body: 'storyHowWeMet', block2Body: 'storyProposal' },
};

// The couple's own headings, for the invitations saved without them before 2026-12-27.
const COUPLE_HEADINGS: Readonly<Record<string, SectionTextKey>> = {
    'partnerA.role': 'bride',
    'partnerB.role': 'groom',
    'partnerA.familyLabel': 'family',
    'partnerB.familyLabel': 'family',
};

// A text as a CSS string, for `content:` (the hint of a text being typed in).
export function cssString(text: string): string {
    return `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\A ')}"`;
}

// A list item's place and field, from a path like "items.<id>.label".
function itemField(section: InvitationSection, path: string): { index: number; field: string } | undefined {
    const [list, id, field] = path.split('.');
    if (list !== 'items' || !id || !field || !('items' in section.data) || !Array.isArray(section.data.items)) return undefined;
    const index = (section.data.items as { id: string }[]).findIndex((item) => item.id === id);
    return index < 0 ? undefined : { index, field };
}

function rowHint(rows: readonly ProgramRow[], index: number, field: string): SectionHint | undefined {
    const row = rows[index];
    if (!row) return undefined;
    if (field === 'time') return { time: row.time };
    const value = field === 'label' ? row.label : field === 'description' ? row.description : undefined;
    return value ? { key: `program.${value}` } : undefined;
}

// Which hint a field shows the host, for an event of the given type.
export function sectionHint(section: InvitationSection, path: string, eventType: string | null | undefined): SectionHint | undefined {
    const kind = eventKind(eventType);
    switch (section.type) {
        case 'invitation':
            return path === 'text' ? { key: INVITATION_HINTS[kind] } : undefined;
        case 'program':
        case 'programIcons': {
            const item = itemField(section, path);
            const rows = (section.type === 'program' ? PROGRAM_HINTS : PROGRAM_ICON_HINTS)[kind];
            return item && rowHint(rows, item.index, item.field);
        }
        case 'faq': {
            const item = itemField(section, path);
            const row = item && FAQ_HINTS[item.index];
            const key = row && (item.field === 'question' ? row.question : item.field === 'answer' ? row.answer : undefined);
            return key ? { key } : undefined;
        }
        default: {
            const heading = section.type === 'coupleProfiles' || section.type === 'coupleProfilesSimple' ? COUPLE_HEADINGS[path] : undefined;
            if (heading) return { text: heading };
            const field = path.split('.').pop() ?? path;
            const key = FIELD_HINTS[section.type]?.[field];
            return key ? { key } : undefined;
        }
    }
}
