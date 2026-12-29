import { PROOF_EVENT } from '@/components/designs/proof/proofEvent';
import { type InvitationDocument } from '@/lib/invitation/document';
import { resolveEventDates } from '@/lib/invitation/eventLinks';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import type { InvitationSection } from '@/lib/invitation/sections';

const WORDS: Record<string, string> = {
    myParents: 'Οι γονείς μου',
    dad: 'Ο μπαμπάς',
    mom: 'Η μαμά',
    godparents: 'Οι νονοί',
    stayTitle: 'Διαμονή',
    staySubtitle: 'Για όσους έρχονται από μακριά, προτείνουμε τα παρακάτω καταλύματα.',
    faqTitle: 'Συχνές Ερωτήσεις',
    contactTitleBaptism: 'Επικοινωνήστε με τους γονείς μου',
    dressCodeNote: 'Σας προτρέπουμε να φορέσετε αυτά τα χρώματα για τη μεγάλη μας μέρα',
};

// A baptism as a new event stores it, headings included, with what its hosts typed in: the family, and a section of each
// kind that is saved in the invitation alone. The last is one that no design has a look for.
export function proofDocument(): InvitationDocument {
    let next = 0;
    const newId = () => `proof-${next++}`;
    const text = (key: string) => WORDS[key] ?? '';
    const parents = createSection('parentsPhoto', 'BAPTISM', newId, text);
    const godparents = createSection('godparents', 'BAPTISM', newId, text);
    if (parents.type === 'parentsPhoto') {
        [parents.data.parentA.name, parents.data.parentB.name] = PROOF_EVENT.parents;
    }
    if (godparents.type === 'godparents') {
        godparents.data.godparents = PROOF_EVENT.godparents.map((name) => ({ id: newId(), name }));
    }
    const filled = (type: NewSectionType, data: object) => {
        const made = createSection(type, 'BAPTISM', newId, text);
        return { ...made, data: { ...made.data, ...data } } as InvitationSection;
    };
    const empty = { schemaVersion: 1, themeId: 'proof', overrides: {}, sections: [] } satisfies InvitationDocument;
    const { title, babyMessage, stay, faq, phone, photos } = PROOF_EVENT;
    const photoRef = ({ id }: { id: string }) => ({ source: 'media' as const, mediaId: id });
    const more = [
        ...resolveEventDates({ ...empty, sections: [filled('date', {})] }, PROOF_EVENT).sections,
        filled('baby', { babyName: title, babyMessage, babyPhoto: photoRef(photos[0]) }),
        filled('photo', { photo: photoRef(photos[1]) }),
        filled('accommodation', { items: [{ id: newId(), email: '', mapUrl: '', ...stay }] }),
        filled('faq', { items: faq.map((one) => ({ id: newId(), ...one })) }),
        filled('contact', { phone, sms: phone }),
        filled('dressCode', {}),
    ];
    return { ...empty, sections: [parents, godparents, ...more] };
}
