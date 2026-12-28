import { applyDateLanguage, type DateLanguage } from '@/lib/invitation/dateDisplay';
import type { FeedModeSectionType, FeedSectionType, InvitationSection, SectionType } from '@/lib/invitation/sections';
import type { SectionStyle } from '@/lib/invitation/sectionStyle';

// A section the host can add from the invitation editor (the footer comes with the theme; the feed's own come from lib/feedSections).
export type NewSectionType = Exclude<SectionType, 'footer' | FeedSectionType | FeedModeSectionType | 'feedModule'>;

type SectionOf<T extends SectionType> = Extract<InvitationSection, { type: T }>;
type NewSection<T extends NewSectionType> = { name: string; data: SectionOf<T>['data']; style?: Partial<SectionStyle>; elements?: SectionOf<T>['elements'] };

// The old editor started every new section on the theme's background, with
// every theme background open to the host.
const THEME_STYLE: SectionStyle = {
    background: { kind: 'theme', slot: 'auto' },
    hostBackgrounds: { enabled: true, allowed: ['top', 'content', 'extra'] },
    textContrast: 'auto',
};

const NO_CONTACTS = { phone: '', sms: '', email: '', facebook: '', instagram: '', tiktok: '' };

export type EventKind = 'wedding' | 'baptism' | 'other';

export function eventKind(eventType: string | null | undefined): EventKind {
    if (eventType === 'WEDDING') return 'wedding';
    if (eventType === 'BAPTISM') return 'baptism';
    return 'other';
}

// The headings a new section starts with, in the host's language: SectionStart.text in messages (KAN-294).
export const SECTION_TEXT_KEYS = [
    'contactTitleBaptism',
    'contactTitle',
    'galleryTitle',
    'giftTitleBaptism',
    'giftTitle',
    'dad',
    'mom',
    'myParents',
    'godparents',
    'parents',
    'graduatesTitle',
    'countdownLabel',
    'rsvpTitle',
    'stayTitle',
    'staySubtitle',
    'programWedding',
    'programBaptism',
    'programEvent',
    'programIcons',
    'programSubtitle',
    'programSubtitleBaptism',
    'faqTitle',
    'groom',
    'bride',
    'family',
    'coupleContactTitle',
    'coupleContactBride',
    'coupleContactGroom',
    'sponsorsTitle',
    'storyHowWeMet',
    'storyProposal',
    'dressCodeNote',
] as const;

export type SectionTextKey = (typeof SECTION_TEXT_KEYS)[number];

// dateLanguage: the language of a new date's words, on the feed (owner, 2026-12-24); Greek without one.
export type SectionCopy = ((key: SectionTextKey) => string) & { dateLanguage?: DateLanguage };

// No headings: for sections made where no language is at hand (a photo, a frame). Never sample words.
export const NO_COPY: SectionCopy = () => '';

// How many rows a new list starts with. The rows are empty: the host sees each one's hint (lib/invitation/sectionHints).
export const PROGRAM_ROWS: Record<EventKind, number> = { wedding: 3, baptism: 2, other: 1 };
export const PROGRAM_ICON_ROWS: Record<EventKind, number> = { wedding: 5, baptism: 5, other: 3 };
export const FAQ_ROWS = 2;

function emptyRows<T>(count: number, row: () => T): T[] {
    return Array.from({ length: count }, row);
}

// A new date's words in another language than they are written in; the same section when there is nothing to change.
export function inDateLanguage<T extends InvitationSection>(section: T, language: DateLanguage | undefined): T {
    if (section.type !== 'date' || !language || section.data.displayLanguage === language) return section;
    const data = { ...section.data };
    applyDateLanguage(data, language);
    // Only the words it already had: the date draws the rest by itself, and a theme styles the same ones in both languages.
    return { ...section, data: Object.fromEntries(Object.entries(data).filter(([key]) => key in section.data)) as typeof data };
}

type Make<T extends NewSectionType> = (newId: () => string, kind: EventKind, text: SectionCopy) => NewSection<T>;

// The starting content of each new section. Headings are real words in the host's language; everything the host
// must fill in (names, numbers, places, rows) starts empty and shows the host a hint instead, so no sample value can
// be saved or reach guests (KAN-294, owner 2026-11-30).
const DEFAULTS: { [T in NewSectionType]: Make<T> } = {
    top: () => ({ name: 'TOP Section', data: {} }),
    baby: () => ({ name: 'Μωρό', data: { babyName: '', babyMessage: '' } }),
    // A wedding's parents are the bride's and the groom's (KAN-326); a baptism's are the baby's.
    parentsPhoto: (_newId, kind, text) => ({
        name: 'Γονείς',
        data:
            kind === 'wedding'
                ? { parentsTitle: text('parents'), parentA: { label: text('bride'), name: '' }, parentB: { label: text('groom'), name: '' } }
                : { parentsTitle: text('myParents'), parentA: { label: text('dad'), name: '' }, parentB: { label: text('mom'), name: '' } },
    }),
    godparents: (newId, _kind, text) => ({
        name: 'Νονοί',
        data: { godparentsTitle: text('godparents'), godparents: [{ id: newId(), name: '' }] },
    }),
    parentsSimple: (newId, _kind, text) => ({
        name: 'Γονείς & Νονοί (απλό)',
        data: {
            parentsTitle: text('parents'),
            parentAName: '',
            parentBName: '',
            godparentsTitle: text('godparents'),
            godparents: [{ id: newId(), name: '' }],
        },
    }),
    invitation: () => ({ name: 'Κείμενο πρόσκλησης', data: { text: '' } }),
    // On the feed the date comes from the event (KAN-293).
    date: () => ({
        name: 'Ημερομηνία',
        data: {
            iso: '2026-07-12T18:00',
            displayStyle: 'original',
            displayLanguage: 'el',
            day: 'Κυριακή',
            number: '12',
            month: 'Ιουλίου 2026',
            monthName: 'Ιούλιος',
            monthNumber: '07',
            time: '18:00',
            yearLabel: '2026',
            yearShort: '26',
        },
    }),
    countdown: (_newId, _kind, text) => ({ name: 'Αντίστροφη μέτρηση', data: { label: text('countdownLabel') } }),
    // On the feed the places come from the event (KAN-293).
    locations: () => ({
        name: 'Εκκλησία & Δεξίωση',
        data: {
            ceremony: '',
            ceremonyAddress: '',
            ceremonyMap: '',
            welcomeEnabled: false,
            welcome: 'Welcome Party',
            welcomeAddress: '',
            welcomeMap: '',
            note: '',
            reception: '',
            receptionAddress: '',
            receptionMap: '',
            desktopColumns: 2,
        },
    }),
    parents: () => ({ name: 'Γονείς & Νονοί', data: { parents: '', godparents: '' } }),
    rsvp: (_newId, _kind, text) => ({ name: 'RSVP', data: { title: text('rsvpTitle'), deadline: '' } }),
    gift: (_newId, kind, text) => ({
        name: 'Λίστα βάπτισης',
        data: { title: text(kind === 'baptism' ? 'giftTitleBaptism' : 'giftTitle'), accountHolder: '', bank: '', iban: '' },
    }),
    accommodation: (newId, _kind, text) => ({
        name: 'Διαμονή',
        data: {
            title: text('stayTitle'),
            subtitle: text('staySubtitle'),
            items: [{ id: newId(), name: '', address: '', phone: '', email: '', website: '', mapUrl: '' }],
        },
    }),
    program: (newId, kind, text) => {
        const title = text(({ baptism: 'programBaptism', wedding: 'programWedding', other: 'programEvent' } as const)[kind]);
        return { name: 'Πρόγραμμα', data: { title, items: emptyRows(PROGRAM_ROWS[kind], () => ({ id: newId(), time: '', label: '' })) } };
    },
    programIcons: (newId, kind, text) => ({
        name: 'Πρόγραμμα Timeline Icons',
        data: {
            title: text('programIcons'),
            subtitle: text(kind === 'baptism' ? 'programSubtitleBaptism' : 'programSubtitle'),
            items: emptyRows(PROGRAM_ICON_ROWS[kind], () => ({ id: newId(), time: '', label: '', description: '', icon: { kind: 'auto' as const } })),
        },
    }),
    contact: (_newId, kind, text) => ({
        name: 'Επικοινωνία',
        data: { title: text(kind === 'baptism' ? 'contactTitleBaptism' : 'contactTitle'), ...NO_CONTACTS },
    }),
    gallery: (_newId, _kind, text) => ({
        name: 'Photo Gallery',
        data: { title: text('galleryTitle'), images: [], layout: 'grid', shape: 'roundedSquare' },
    }),
    faq: (newId, _kind, text) => ({
        name: 'Συχνές Ερωτήσεις',
        data: { title: text('faqTitle'), items: emptyRows(FAQ_ROWS, () => ({ id: newId(), question: '', answer: '' })) },
    }),
    blank: () => ({ name: 'Κενό Section', data: {} }),
    photo: () => ({ name: 'Φωτογραφία', data: { imageY: 50 }, style: { minHeight: 420 } }),
    coupleNames: () => ({ name: 'Ονόματα Ζευγαριού', data: { partnerAName: '', partnerBName: '' } }),
    // The block titles "Our Story" and "The proposal" stay as they were (owner, 2026-11-30).
    ourStoryProposal: (_newId, _kind, text) => ({
        name: 'Η ιστορία μας',
        data: {
            block1Title: 'Our Story',
            block1Subtitle: text('storyHowWeMet'),
            block1Body: '',
            block2Title: 'The proposal',
            block2Subtitle: text('storyProposal'),
            block2Body: '',
        },
    }),
    dressCode: (_newId, _kind, text) => ({
        name: 'Dress Code',
        data: { title: 'Dress Code', note: text('dressCodeNote'), colors: ['#4c5c3a', '#8fa17a', '#c97b83', '#a08974', '#e3c5ad'] },
    }),
    coupleContact: (_newId, _kind, text) => ({
        name: 'Επικοινωνία Ζευγαριού',
        data: {
            title: text('coupleContactTitle'),
            partnerA: { name: text('coupleContactBride'), ...NO_CONTACTS },
            partnerB: { name: text('coupleContactGroom'), ...NO_CONTACTS },
        },
    }),
    weddingSponsors: (newId, _kind, text) => ({
        name: 'Κουμπάροι',
        data: { sponsorsTitle: text('sponsorsTitle'), sponsors: [{ id: newId(), name: '' }] },
    }),
    // Its graduates are the feed cover's (KAN-306).
    graduates: (_newId, _kind, text) => ({ name: 'Απόφοιτοι', data: { title: text('graduatesTitle'), style: 'cap' } }),
    // The bride first, as in the contacts above and the wizard's names.
    coupleProfiles: (_newId, _kind, text) => ({
        name: 'Το ζευγάρι',
        data: {
            partnerA: { name: '', role: text('bride'), familyLabel: text('family'), familyNames: '' },
            partnerB: { name: '', role: text('groom'), familyLabel: text('family'), familyNames: '' },
            desktopColumns: 2,
        },
    }),
    coupleProfilesSimple: (_newId, _kind, text) => ({
        name: 'Το ζευγάρι (χωρίς φωτο)',
        data: {
            partnerA: { name: '', role: text('bride'), familyLabel: text('family'), familyNames: '' },
            partnerB: { name: '', role: text('groom'), familyLabel: text('family'), familyNames: '' },
            desktopColumns: 2,
        },
    }),
    weddingSponsorsSimple: (_newId, _kind, text) => ({
        name: 'Κουμπάροι (χωρίς φωτο)',
        data: { sponsorsTitle: text('sponsorsTitle'), sponsorsNames: '' },
    }),
    // Starts with one empty frame for the admin to pick.
    photoFrame: (newId) => ({
        name: 'Φωτογραφία με κορνίζα',
        data: {},
        style: { minHeight: 420 },
        elements: [
            {
                id: newId(),
                kind: 'photoFrame',
                frameId: '',
                imageX: 50,
                imageY: 50,
                zoom: 1,
                boxScale: 1,
                imageWidth: 0,
                imageHeight: 0,
                animation: 'none',
            },
        ],
    }),
    game: () => ({ name: 'Παιχνίδι', data: {} }),
};

export const newSectionId = () => crypto.randomUUID();

// A new section of the given type: headings from `text` (the host's language), nothing to fill in.
// `newId` makes the section's id first, then its items' ids in order.
export function createSection(
    type: NewSectionType,
    eventType: string,
    newId: () => string = newSectionId,
    text: SectionCopy = NO_COPY,
): InvitationSection {
    const id = newId();
    const made = (DEFAULTS[type] as Make<NewSectionType>)(newId, eventKind(eventType), text);
    const section = {
        id,
        type,
        name: made.name,
        visible: true,
        locked: false,
        data: made.data,
        textStyles: {},
        elements: made.elements ?? [],
        style: { ...THEME_STYLE, ...made.style },
    } as InvitationSection;
    return inDateLanguage(section, text.dateLanguage);
}
