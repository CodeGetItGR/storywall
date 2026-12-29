import { contactLinks } from '@/lib/invitation/contactLinks';
import {
    faqItemHasContent,
    personHasContent,
    programItemHasContent,
    stayHasContent,
} from '@/lib/invitation/listContent';
import type { InvitationSection } from '@/lib/invitation/sections';

// Whether a section has something for guests besides its headings (KAN-294, owner 2026-11-30): a new section starts
// with its headings and empty fields, and guests see nothing of it until the host fills one in. Sections that always
// show something (the RSVP form, the dress code's colours, the date) and the ones with rules of their own
// (lib/invitation/gallery isEmptyForGuests) are left out.

const filled = (...values: (string | undefined)[]) => values.some((value) => Boolean(value?.trim()));

type Partner = { name: string; familyNames: string; photo?: unknown };
export const partnerHasContent = (partner: Partner) => filled(partner.name, partner.familyNames) || Boolean(partner.photo);

// A text, a picture or a link the host added to the section. The theme's own drawings come with it, and say nothing alone.
function hasAddedContent(section: InvitationSection): boolean {
    return section.elements.some((element) => {
        if (element.kind === 'text') return filled(element.text);
        if (element.kind === 'image') return element.image.source !== 'theme';
        return element.kind === 'link';
    });
}

// The note a new dress code starts with (SectionStart.dressCodeNote): it speaks of colours, so without any it says nothing.
export const DRESS_CODE_START_NOTES: readonly string[] = [
    'Σας προτρέπουμε να φορέσετε αυτά τα χρώματα για τη μεγάλη μας μέρα',
    "We'd love you to wear these colours on our big day.",
];

// A new event's dress code starts with no colours: it shows guests nothing until the host picks one or writes a note.
export function dressCodeIsEmpty(section: Extract<InvitationSection, { type: 'dressCode' }>): boolean {
    const { colors, note } = section.data;
    return colors.length === 0 && (!filled(note) || DRESS_CODE_START_NOTES.includes(note.trim())) && !hasAddedContent(section);
}

// The section's own content, by type; undefined for a type that is never empty this way.
function hasOwnContent(section: InvitationSection): boolean | undefined {
    switch (section.type) {
        case 'invitation':
            return filled(section.data.text);
        case 'contact':
            return contactLinks(section.data).length > 0;
        case 'coupleContact':
            return contactLinks(section.data.partnerA).length > 0 || contactLinks(section.data.partnerB).length > 0;
        case 'gift':
            return filled(section.data.accountHolder, section.data.bank, section.data.iban);
        case 'baby':
            return filled(section.data.babyName, section.data.babyMessage) || Boolean(section.data.babyPhoto);
        case 'parentsPhoto': {
            const { parentA, parentB } = section.data;
            return filled(parentA.name, parentB.name) || Boolean(parentA.photo || parentB.photo);
        }
        case 'godparents':
            return section.data.godparents.some(personHasContent);
        case 'weddingSponsors':
            return section.data.sponsors.some(personHasContent);
        case 'parentsSimple':
            return filled(section.data.parentAName, section.data.parentBName) || section.data.godparents.some(personHasContent);
        case 'parents':
            return filled(section.data.parents, section.data.godparents);
        case 'locations': {
            const { data } = section;
            const welcome = data.welcomeEnabled && filled(data.welcome, data.welcomeAddress, data.welcomeMap);
            return filled(data.ceremony, data.ceremonyAddress, data.ceremonyMap, data.reception, data.receptionAddress, data.receptionMap, data.note) || welcome;
        }
        case 'accommodation':
            return section.data.items.some(stayHasContent);
        case 'program':
        case 'programIcons':
            return section.data.items.some(programItemHasContent);
        case 'faq':
            return section.data.items.some(faqItemHasContent);
        case 'coupleNames':
            return filled(section.data.partnerAName, section.data.partnerBName);
        case 'coupleProfiles':
        case 'coupleProfilesSimple':
            return partnerHasContent(section.data.partnerA) || partnerHasContent(section.data.partnerB);
        case 'weddingSponsorsSimple':
            return filled(section.data.sponsorsNames);
        case 'ourStoryProposal':
            return filled(section.data.block1Body, section.data.block2Body);
        default:
            return undefined;
    }
}

// True when guests would see only headings, or nothing, of this section.
export function holdsOnlyHeadings(section: InvitationSection): boolean {
    const own = hasOwnContent(section);
    return own === false && !hasAddedContent(section);
}
