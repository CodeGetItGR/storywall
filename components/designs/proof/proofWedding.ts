import { photoRef, sampleDocument, type SampleWords } from '@/components/designs/proof/proofDocument';
import { PROOF_EVENT, type ProofEvent, session, wish } from '@/components/designs/proof/proofEvent';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';

// The sample wedding the admin sees a design for weddings with. Every word of it is one that the app already had: its sample
// invitation (SAMPLE_SECTIONS), what a new section starts with and hints at (SectionStart), and the wizard's and the home
// page's sample wishes.

const { coupleNames, coupleProfiles, locations, ourStoryProposal, weddingSponsorsSimple } = SAMPLE_SECTIONS;
const { partnerAName: BRIDE, partnerBName: GROOM } = coupleNames.data;
const { ceremony: CHURCH, ceremonyAddress, reception: ESTATE } = locations.data;
const COUPLE = `${BRIDE} & ${GROOM}`;

const photo = (id: string) => ({ id, url: `/landing/${id}.webp` });
const PHOTOS = {
    bride: photo('02-bride-preparation-santorini'),
    trip: photo('05-honeymoon-paris'),
    ceremony: photo('03-wedding-ceremony-santorini'),
    dance: photo('04-wedding-reception-santorini'),
};

export const PROOF_WEDDING: ProofEvent = {
    ...PROOF_EVENT,
    eventType: 'WEDDING',
    title: COUPLE,
    startAt: '2027-05-09T19:00:00+03:00',
    location: { name: CHURCH, address: ceremonyAddress, mapsUrl: null },
    sessions: [
        session(0, '19:00', 'Τελετή Γάμου', { locationName: CHURCH, isMain: true }),
        session(1, '21:00', 'Δεξίωση', { locationName: ESTATE, isSecondary: true }),
        session(2, '23:00', 'Χορός & Διασκέδαση'),
    ],
    poem: 'Με χαρά σας προσκαλούμε στον γάμο μας.',
    wishes: [
        wish('Ελένη', 'Σας ευχόμαστε μια ζωή γεμάτη ευτυχία.'),
        wish('Σοφία', 'Να είστε πάντα καλά, με υγεία και χαρά!'),
        wish('Νίκος', 'Να ζήσετε!'),
        wish('Γιώργος', 'Ευχαριστούμε για όλα! Περάσαμε υπέροχα!'),
    ],
    photos: Object.values(PHOTOS),
    gift: { ...PROOF_EVENT.gift, holder: COUPLE },
};

export const WEDDING_WORDS: SampleWords = {
    bride: 'Η νύφη',
    groom: 'Ο γαμπρός',
    family: 'Οικογένεια',
    sponsorsTitle: 'Οι κουμπάροι',
    storyHowWeMet: 'Η γνωριμία μας',
    storyProposal: 'Η πρόταση',
    dressCodeNote: 'Σας προτρέπουμε να φορέσετε αυτά τα χρώματα για τη μεγάλη μας μέρα',
    coupleContactTitle: 'Επικοινωνία με το ζευγάρι',
    coupleContactBride: 'Νύφη',
    coupleContactGroom: 'Γαμπρός',
};

export const weddingDocument = (): InvitationDocument =>
    sampleDocument(PROOF_WEDDING, WEDDING_WORDS, (fill, newId) => {
        const { phone } = PROOF_WEDDING;
        // The sample invitation has him first, a new event her.
        const { partnerA: groom, partnerB: bride } = coupleProfiles.data;
        const { block1Body, block2Body } = ourStoryProposal.data;
        return [
            fill('coupleNames', () => coupleNames.data),
            fill('coupleProfiles', ({ partnerA, partnerB }) => ({
                partnerA: { ...partnerA, name: BRIDE, familyNames: bride.familyNames, photo: photoRef(PHOTOS.bride) },
                partnerB: { ...partnerB, name: GROOM, familyNames: groom.familyNames, photo: photoRef(PHOTOS.ceremony) },
            })),
            fill('weddingSponsors', () => ({
                sponsors: weddingSponsorsSimple.data.sponsorsNames.split('\n').map((name) => ({ id: newId(), name })),
            })),
            fill('ourStoryProposal', () => ({ block1Body, block2Body })),
            fill('dressCode', () => ({})),
            fill('coupleContact', ({ partnerA, partnerB }) => ({ partnerA: { ...partnerA, phone, sms: phone }, partnerB: { ...partnerB, phone } })),
        ];
    });
