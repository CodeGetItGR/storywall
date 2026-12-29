import { PROOF_EVENT, type ProofEvent } from '@/components/designs/proof/proofEvent';
import { type InvitationDocument } from '@/lib/invitation/document';
import { resolveEventDates } from '@/lib/invitation/eventLinks';
import { createSection, type NewSectionType, type SectionTextKey } from '@/lib/invitation/newSection';
import type { InvitationSection } from '@/lib/invitation/sections';

// The headings a new section starts with (SectionStart.text in messages), for the sections of the samples.
export type SampleWords = Partial<Record<SectionTextKey, string>>;
export const SHARED_WORDS: SampleWords = {
    stayTitle: 'Διαμονή',
    staySubtitle: 'Για όσους έρχονται από μακριά, προτείνουμε τα παρακάτω καταλύματα.',
    faqTitle: 'Συχνές Ερωτήσεις',
};
export const BAPTISM_WORDS: SampleWords = {
    myParents: 'Οι γονείς μου',
    dad: 'Ο μπαμπάς',
    mom: 'Η μαμά',
    godparents: 'Οι νονοί',
    contactTitleBaptism: 'Επικοινωνήστε με τους γονείς μου',
};

type DataOf<T extends NewSectionType> = Extract<InvitationSection, { type: T }>['data'];
// A section as a new event stores it, with what its hosts typed in.
type Fill = <T extends NewSectionType>(type: T, typed: (starts: DataOf<T>) => Partial<DataOf<T>>) => InvitationSection;
export const photoRef = ({ id }: { id: string }) => ({ source: 'media' as const, mediaId: id });

// An event's invitation with a section of each kind that is saved in it alone: first the family's own, then what every event
// can have. The last is one that no design has a look for.
export function sampleDocument(
    event: ProofEvent,
    words: SampleWords,
    family: (fill: Fill, newId: () => string) => InvitationSection[],
): InvitationDocument {
    let next = 0;
    const newId = () => `proof-${next++}`;
    const fill: Fill = (type, typed) => {
        const made = createSection(type, event.eventType, newId, (key) => words[key] ?? SHARED_WORDS[key] ?? '');
        return { ...made, data: { ...made.data, ...typed(made.data as DataOf<typeof type>) } } as InvitationSection;
    };
    const empty = { schemaVersion: 1, themeId: 'proof', overrides: {}, sections: [] } satisfies InvitationDocument;
    const { stay, faq, photos } = event;
    // Words the app has elsewhere, on the sheet for whatever a design doesn't draw
    const own = fill('blank', () => ({}));
    own.elements = [
        { id: newId(), kind: 'text', role: 'title', text: 'Υποδοχή', style: {} },
        { id: newId(), kind: 'text', role: 'paragraph', text: 'Καλωσόρισμα καλεσμένων', style: {} },
        { id: newId(), kind: 'link', text: 'Δείτε περισσότερα', url: 'https://example.com' },
    ];
    const sections = [
        ...family(fill, newId),
        ...resolveEventDates({ ...empty, sections: [fill('date', () => ({}))] }, event).sections,
        fill('photo', () => ({ photo: photoRef(photos[1]) })),
        fill('accommodation', () => ({ items: [{ id: newId(), email: '', mapUrl: '', ...stay }] })),
        fill('faq', () => ({ items: faq.map((one) => ({ id: newId(), ...one })) })),
        own,
    ];
    return { ...empty, sections };
}

export const proofDocument = (): InvitationDocument =>
    sampleDocument(PROOF_EVENT, BAPTISM_WORDS, (fill, newId) => {
        const { title, parents, godparents, babyMessage, phone, photos } = PROOF_EVENT;
        return [
            fill('parentsPhoto', ({ parentA, parentB }) => ({ parentA: { ...parentA, name: parents[0] }, parentB: { ...parentB, name: parents[1] } })),
            fill('godparents', () => ({ godparents: godparents.map((name) => ({ id: newId(), name })) })),
            fill('baby', () => ({ babyName: title, babyMessage, babyPhoto: photoRef(photos[0]) })),
            fill('contact', () => ({ phone, sms: phone })),
        ];
    });
