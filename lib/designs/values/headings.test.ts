import { describe, expect, it } from 'vitest';

import { headingText, STARTING_WORDS } from '@/lib/designs/values/headings';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import type { InvitationSection } from '@/lib/invitation/sections';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const WORDS = { el: 'Ο θίασός μας', en: 'Our troupe' };
// Every section with a heading of its own from before designs, and where that is.
const OWN = {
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
} as const;
const TYPES = Object.keys(OWN) as (keyof typeof OWN)[];
const MESSAGES = { el: el.SectionStart.text, en: en.SectionStart.text } as Record<'el' | 'en', Record<string, string>>;

const made = (type: NewSectionType, eventType: string, lang: 'el' | 'en'): InvitationSection => {
    let next = 0;
    return createSection(
        type,
        eventType,
        () => `id-${next++}`,
        (key) => MESSAGES[lang][key] ?? '',
    );
};
// What new sections started with once (git history of newSection.ts and SectionStart.text)
const BEFORE = [
    ['gift', 'Προαιρετική Λίστα βάπτισης'],
    ['weddingSponsors', 'Wedding sponsors'],
    ['dressCode', 'DRESS CODE'],
] as const;
const titled = (type: keyof typeof OWN, title: string) => {
    const section = made(type, 'BAPTISM', 'el');
    return { ...section, data: { ...section.data, [OWN[type]]: title } } as InvitationSection;
};

describe('headingText', () => {
    // A section made in either language, for any event: each says one of the starting words, so the design's own show.
    it.each(
        TYPES.flatMap((type) =>
            ['BAPTISM', 'WEDDING', 'BIRTHDAY'].flatMap((event) => (['el', 'en'] as const).map((lang) => [type, event, lang] as const)),
        ),
    )('shows the design’s heading on a new %s of a %s made in %s, in the viewer’s language', (type, event, lang) => {
        const section = made(type, event, lang);
        expect(headingText(section, WORDS, 'el')).toMatchObject({ shown: 'Ο θίασός μας', path: OWN[type] });
        expect(headingText(section, WORDS, 'en')).toMatchObject({ shown: 'Our troupe', path: OWN[type] });
    });

    it.each(TYPES)('shows what the host wrote on a %s in every language, and nothing where they emptied it', (type) => {
        expect(headingText(titled(type, 'Δικά μας λόγια'), WORDS, 'en')?.shown).toBe('Δικά μας λόγια');
        expect(headingText(titled(type, ''), WORDS, 'el')?.shown).toBe('');
    });

    it('keeps the section’s own heading where the design has none', () => {
        expect(headingText(titled('gallery', 'Οι φωτογραφίες μας'), undefined, 'en')?.shown).toBe('Οι φωτογραφίες μας');
        expect(headingText(made('invitation', 'BAPTISM', 'el'), undefined, 'el')).toBeUndefined();
    });

    it('keeps any other section’s heading with the design’s own texts', () => {
        const rsvp = made('invitation', 'BAPTISM', 'el');
        expect(headingText(rsvp, WORDS, 'en')).toMatchObject({ shown: 'Our troupe', path: 'texts.heading' });
        expect(headingText({ ...rsvp, texts: { heading: 'Θα έρθετε;' } }, WORDS, 'en')?.shown).toBe('Θα έρθετε;');
        expect(headingText({ ...rsvp, texts: { heading: '' } }, WORDS, 'el')?.shown).toBe('');
    });

    it.each(BEFORE)('takes the wording that a %s started with before, «%s», for untouched too', (type, title) => {
        expect(headingText(titled(type, title), WORDS, 'el')?.shown).toBe('Ο θίασός μας');
    });

    it('knows no word that no section starts with', () => {
        const { title } = made('dressCode', 'WEDDING', 'el').data as { title: string };
        const spoken = new Set([...Object.values(MESSAGES.el), ...Object.values(MESSAGES.en), ...BEFORE.map(([, word]) => word), title]);
        expect(
            Object.values(STARTING_WORDS)
                .flat()
                .filter((word) => !spoken.has(word)),
        ).toEqual([]);
    });
});
