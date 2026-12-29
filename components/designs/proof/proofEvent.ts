import type { DesignWish } from '@/lib/designs/values/wishes';
import type { InvitationEventData, InvitationEventSession } from '@/lib/invitation/eventLinks';

// The sample baptism the trial draws, as its hosts would have typed it: in Greek for both languages. The owner said yes to
// every word of it on 27 December 2026. The sample wedding is in proofWedding.ts.

export type ProofEvent = InvitationEventData & {
    poem: string;
    wishes: readonly DesignWish[];
    photos: readonly { id: string; url: string }[];
    gift: { holder: string; bank: string; iban: string };
    // What a design may have a section for and the circus doesn't.
    stay: { name: string; address: string; phone: string; website: string };
    faq: readonly { question: string; answer: string }[];
    phone: string;
};
type ProofBaptism = ProofEvent & { parents: readonly string[]; godparents: readonly string[]; babyMessage: string };

// The best score of its game is kept on the phone under this.
export const PROOF_EVENT_ID = 'design-proof';

const CHAPEL = 'Ξωκλήσι Αγίου Γεωργίου';
const ESTATE = 'Κτήμα Μεγάλη Σκηνή';

// Without a map address of its own, a place gets a search for its name (eventPlaces).
export const session = (order: number, clock: string, title: string, more: Partial<InvitationEventSession> = {}): InvitationEventSession => ({
    id: `session-${order}`,
    title,
    description: null,
    startAt: `2027-05-09T${clock}:00+03:00`,
    locationName: null,
    mapsUrl: null,
    displayOrder: order,
    isMain: false,
    isSecondary: false,
    ...more,
});
// His four animals as they pose in his page's album
const photo = (id: string) => ({ id, url: `/design-proof/photos/${id}.webp` });
export const wish = (guestName: string, message: string) => ({ id: guestName, guestName, message });

export const PROOF_EVENT: ProofBaptism = {
    eventType: 'BAPTISM',
    title: 'Ευάγγελος',
    timezone: 'Europe/Athens',
    startAt: '2027-05-09T20:00:00+03:00',
    rsvp: { deadline: null },
    cover: null,
    location: { name: CHAPEL, address: null, mapsUrl: null },
    sessions: [
        session(0, '20:00', 'Το μυστήριο της βάπτισης', { locationName: CHAPEL, isMain: true }),
        session(1, '21:00', 'Καλωσόρισμα και φωτογραφίες'),
        session(2, '21:30', 'Φαγητό και παιχνίδια για παιδιά', { locationName: ESTATE, isSecondary: true }),
        session(3, '23:00', 'Τούρτα, μπαλόνια και χορός'),
    ],
    joinUrl: null,
    poem: 'Την κολυμπήθρα σκέφτομαι,\nΘεέ μου, πώς θα χωρέσω;\nΘα είμαι άραγε όμορφος;\nΘα σκίσω, θα αρέσω;',
    parents: ['Σταύρος', 'Σέβη'],
    godparents: ['Ελένη', 'Νίκος'],
    wishes: [
        wish('Γιαγιά Μαρία', 'Να γελάς πάντα δυνατά!'),
        wish('Θείος Κώστας', 'Να γίνεις ό,τι ονειρευτείς!'),
        wish('Ξάδερφος Άρης', 'Θα σου μάθω ποδήλατο!'),
        wish('Παππούς Νίκος', 'Να κάνεις πολλές σκανταλιές!'),
    ],
    photos: ['clown', 'elephant', 'tiger', 'horse'].map(photo),
    // Zeros, so nobody can send money to it
    gift: { holder: 'Σταύρος και Σέβη', bank: 'Τράπεζα', iban: 'GR00 0000 0000 0000 0000 0000 000' },
    // The words the app itself shows a host there (SectionStart.hints in messages, SAMPLE_SECTIONS)
    babyMessage: 'Ήρθα στον κόσμο με πολλή αγάπη και θα χαρώ πολύ να γιορτάσουμε μαζί τη βάπτισή μου.',
    stay: { name: 'Ξενοδοχείο', address: 'Ρόδος', phone: '6900000000', website: 'https://example.com' },
    faq: [
        { question: 'Τι να φορέσω;', answer: 'Ό,τι σας κάνει να νιώθετε άνετα και όμορφα!' },
        { question: 'Υπάρχει πάρκινγκ;', answer: 'Ναι, υπάρχει διαθέσιμος χώρος στάθμευσης κοντά στον χώρο.' },
    ],
    phone: '6900000000',
};
