import type { DesignWords } from '@/lib/designs/format';
import type { DesignText } from '@/lib/designs/values/types';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';
import { readTextField } from '@/lib/invitation/textEditing';

// A section's heading: the design's own words until the host writes theirs.

// Where a section already keeps a heading. Any other's goes with the design's own texts (sections.ts).
const HEADING_PATHS: Partial<Record<SectionType, string>> = {
    parentsPhoto: 'parentsTitle',
    godparents: 'godparentsTitle',
    countdown: 'label',
    gallery: 'title',
    gift: 'title',
    accommodation: 'title',
    faq: 'title',
    contact: 'title',
    coupleContact: 'title',
    weddingSponsors: 'sponsorsTitle',
    dressCode: 'title',
};

// The words a new section starts with, in both languages and as they were before: a heading that still says them was
// never touched by the host, so the design's own shows (SectionStart.text in messages; headings.test.ts keeps them equal).
export const STARTING_WORDS: Partial<Record<SectionType, readonly string[]>> = {
    parentsPhoto: ['Οι γονείς μου', 'My parents', 'Οι γονείς', 'Parents'],
    godparents: ['Οι νονοί', 'Godparents'],
    countdown: ['Ραντεβού σε...', 'See you in...'],
    gallery: ['Οι φωτογραφίες μας', 'Our photos'],
    gift: [
        'Προαιρετική λίστα βάπτισης',
        'Optional baptism gift list',
        'Προαιρετική λίστα δώρων',
        'Optional gift list',
        // Until the section's words moved to the messages
        'Προαιρετική Λίστα βάπτισης',
    ],
    accommodation: ['Διαμονή', 'Stay'],
    faq: ['Συχνές Ερωτήσεις', 'FAQ'],
    contact: ['Επικοινωνήστε με τους γονείς μου', 'Get in touch with my parents', 'Επικοινωνήστε μαζί μας', 'Get in touch with us'],
    coupleContact: ['Επικοινωνία με το ζευγάρι', 'Contact the couple'],
    // The last word of these two is what they started with until December 2026
    weddingSponsors: ['Οι κουμπάροι', 'Best man & maid of honour', 'Wedding sponsors'],
    dressCode: ['Dress Code', 'DRESS CODE'],
};

// The heading and where it is saved. Undefined when neither the design nor the section has one.
export function headingText(section: InvitationSection, words: DesignWords | undefined, lang: 'el' | 'en'): DesignText | undefined {
    const path = HEADING_PATHS[section.type] ?? 'texts.heading';
    const saved = readTextField(section, path);
    const isUntouched = saved === undefined || STARTING_WORDS[section.type]?.includes(saved.trim());
    const shown = isUntouched ? (words?.[lang] ?? saved) : saved;
    return shown === undefined ? undefined : { shown, path, hint: words?.[lang] };
}
