import { describe, expect, it } from 'vitest';

import { STAGING_THEMES } from '@/lib/__fixtures__/stagingThemes';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { dateDisplayModel } from '@/lib/invitation/dateDisplay';
import { resolveEventDates } from '@/lib/invitation/eventLinks';
import { createSection, FAQ_ROWS, type NewSectionType, NO_COPY, PROGRAM_ICON_ROWS, PROGRAM_ROWS, type SectionCopy } from '@/lib/invitation/newSection';
import { isSaveMyDateSectionType, SECTION_TYPES, sectionSchema } from '@/lib/invitation/sections';
import { readFeedVersion, readThemePreview } from '@/lib/invitation/themePreview';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const NEW_TYPES = SECTION_TYPES.filter((type): type is NewSectionType => type !== 'footer' && isSaveMyDateSectionType(type));
const EVENT_TYPES = ['WEDDING', 'BAPTISM', 'BIRTHDAY', 'GRADUATION'] as const;
const LOCALES = ['el', 'en'] as const;

// Every string a section holds, at any depth.
function strings(value: unknown): string[] {
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(strings);
    if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
    return [];
}

function leaves(tree: unknown): string[] {
    return strings(tree).filter((text) => text.trim() !== '');
}

// What the old editor filled new sections with, and every hint the host now sees in their place.
const OLD_SAMPLES = [
    '6900000000',
    'GR00 0000 0000 0000 0000 0000 000',
    'Τράπεζα Demo',
    'Οδυσσέας',
    'Νίκος Παπαδόπουλος',
    'Μαρία Ιωάννου',
    'Ελένη Δημητρίου',
    'Ιερός Ναός Αγίου Νικολάου',
    'Κτήμα Αύρα',
    'Λεωφόρος Ρόδου 12',
    'Μαρία & Νίκος',
    'Άννα & Γιώργος',
    'Απαντήστε έως 5 Ιουλίου',
    'Ξενοδοχείο Demo',
    '210 1234567',
    'info@example.gr',
    'Μαριάννα',
    'Ζαχαρίας',
    'Σάκης Ζάρρας',
    'Λυδία Πάσχου',
    'Τι να φορέσω;',
    'Υπάρχει πάρκινγκ;',
    'Με μεγάλη χαρά σας προσκαλούμε στη βάπτιση του μικρού μας.',
];
const HINTS = new Set([...leaves(el.SectionStart.hints), ...leaves(en.SectionStart.hints)]);
const PROGRAM_TIMES = /^\d{2}:\d{2}$/;

describe('createSection (KAN-294)', () => {
    describe.each(EVENT_TYPES)('for %s', (eventType) => {
        it.each(NEW_TYPES)('makes a valid, shown, unlocked %s with no sample value', (type) => {
            for (const locale of LOCALES) {
                const section = createSection(type, eventType, undefined, sectionCopy(locale));
                expect(sectionSchema.safeParse(section).success).toBe(true);
                expect(section).toMatchObject({ type, visible: true, locked: false });

                const held = strings(section.data).concat(strings(section.elements));
                for (const text of held) {
                    expect(OLD_SAMPLES).not.toContain(text);
                    expect(HINTS.has(text)).toBe(false);
                }
                // A schedule's times are hints too; only the date section holds a time of its own.
                if (type !== 'date') expect(held.filter((text) => PROGRAM_TIMES.test(text))).toEqual([]);
            }
        });
    });

    it('writes a new date in the host language, on the feed only', () => {
        const date = (copy: SectionCopy) => {
            const section = createSection('date', 'WEDDING', () => 'date', copy);
            if (section.type !== 'date') throw new Error('expected a date');
            return section;
        };
        expect(date(sectionCopy('en')).data).toMatchObject({ displayLanguage: 'en', day: 'Sunday', month: 'July 2026', monthName: 'July' });
        expect(dateDisplayModel(date(sectionCopy('en')).data)).toMatchObject({ weekday: 'Sunday', monthGenitive: 'July', periodLabel: 'IN THE AFTERNOON' });
        // A Greek host's is as it always was, and so is one made without the host's language.
        expect(date(sectionCopy('el'))).toEqual(date(NO_COPY));
        expect(date(NO_COPY).data).toMatchObject({ displayLanguage: 'el', day: 'Κυριακή', month: 'Ιουλίου 2026', monthName: 'Ιούλιος' });
    });

    it("keeps an English host's date in English once the event fills it", () => {
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const event = { eventType: 'WEDDING', title: '', timezone: 'Europe/Athens', rsvp: null, cover: null, location: { name: null, address: null, mapsUrl: null }, sessions: null, joinUrl: null };
        const layout = defaultFeedLayout({ sections: [createSection('date', 'WEDDING', undefined, sectionCopy('en'))] });
        months.forEach((month, index) => {
            const startAt = `2027-${String(index + 1).padStart(2, '0')}-10T12:00:00Z`;
            const section = resolveEventDates(layout, { ...event, startAt }).sections.find(({ type }) => type === 'date')!;
            expect(section.data).toMatchObject({ monthName: month, monthGenitive: month, month: `${month} 2027`, periodLabel: 'IN THE AFTERNOON' });
            expect(strings(section.data).join(' ')).not.toMatch(/[\u0370-\u03ff]/);
        });
    });

    it.each(STAGING_THEMES)("keeps an English host's date in English on the theme %s", (_name, theme) => {
        const dto = { ...theme, assetUrls: {} };
        const target = { ...readThemePreview(dto), imageIds: new Set(theme.imageIds), feedDocument: readFeedVersion(dto), newEvent: true };
        const onTheme = (locale: 'el' | 'en') => {
            const layout = defaultFeedLayout({ sections: [createSection('date', theme.eventType, () => 'date', sectionCopy(locale))] });
            return planFeedThemeSwitch(layout, target, new Set()).sections.find(({ type }) => type === 'date');
        };
        const date = onTheme('en');
        expect(date?.data).toMatchObject({ displayLanguage: 'en', day: 'Sunday', monthName: 'July' });
        // The same look as a Greek host's, down to the texts' own styles.
        expect({ ...date, data: null }).toEqual({ ...onTheme('el'), data: null });
    });

    it('writes its headings in the host language', () => {
        const contact = (eventType: string, locale: 'el' | 'en') => createSection('contact', eventType, undefined, sectionCopy(locale)).data;
        expect(contact('BAPTISM', 'el')).toMatchObject({ title: el.SectionStart.text.contactTitleBaptism, phone: '', sms: '' });
        expect(contact('WEDDING', 'el')).toMatchObject({ title: el.SectionStart.text.contactTitle });
        expect(contact('WEDDING', 'en')).toMatchObject({ title: en.SectionStart.text.contactTitle });
        expect(createSection('faq', 'WEDDING', undefined, sectionCopy('en')).data).toMatchObject({ title: en.SectionStart.text.faqTitle });
    });

    it('picks its headings by event type', () => {
        const giftTitle = (eventType: string) => createSection('gift', eventType, undefined, sectionCopy('el')).data;
        expect(giftTitle('BAPTISM')).toMatchObject({ title: el.SectionStart.text.giftTitleBaptism });
        expect(giftTitle('WEDDING')).toMatchObject({ title: el.SectionStart.text.giftTitle });

        const programTitle = (eventType: string) => createSection('program', eventType, undefined, sectionCopy('en')).data;
        expect(programTitle('WEDDING')).toMatchObject({ title: en.SectionStart.text.programWedding });
        expect(programTitle('BAPTISM')).toMatchObject({ title: en.SectionStart.text.programBaptism });
        expect(programTitle('BIRTHDAY')).toMatchObject({ title: en.SectionStart.text.programEvent });

        const iconsSubtitle = (eventType: string) => createSection('programIcons', eventType, undefined, sectionCopy('el')).data;
        expect(iconsSubtitle('BAPTISM')).toMatchObject({ subtitle: el.SectionStart.text.programSubtitleBaptism });
        expect(iconsSubtitle('WEDDING')).toMatchObject({ subtitle: el.SectionStart.text.programSubtitle });
    });

    it("starts a wedding's parents with the couple's words, a baptism's with the parents' (KAN-326)", () => {
        const parents = (eventType: string, locale: 'el' | 'en') => createSection('parentsPhoto', eventType, undefined, sectionCopy(locale)).data;
        expect(parents('WEDDING', 'el')).toMatchObject({
            parentsTitle: el.SectionStart.text.parents,
            parentA: { label: el.SectionStart.text.bride, name: '' },
            parentB: { label: el.SectionStart.text.groom, name: '' },
        });
        expect(parents('WEDDING', 'en')).toMatchObject({ parentsTitle: en.SectionStart.text.parents });
        expect(parents('BAPTISM', 'el')).toMatchObject({
            parentsTitle: el.SectionStart.text.myParents,
            parentA: { label: el.SectionStart.text.dad, name: '' },
            parentB: { label: el.SectionStart.text.mom, name: '' },
        });
    });

    it('starts lists with empty rows, as many as the old sample rows', () => {
        const rows = (type: 'program' | 'programIcons' | 'faq', eventType: string) => {
            const section = createSection(type, eventType, undefined, sectionCopy('el'));
            return 'items' in section.data ? (section.data.items as Record<string, unknown>[]) : [];
        };
        expect(rows('program', 'WEDDING')).toHaveLength(PROGRAM_ROWS.wedding);
        expect(rows('program', 'BAPTISM')).toHaveLength(PROGRAM_ROWS.baptism);
        expect(rows('program', 'BIRTHDAY')).toHaveLength(PROGRAM_ROWS.other);
        expect(rows('programIcons', 'WEDDING')).toHaveLength(PROGRAM_ICON_ROWS.wedding);
        expect(rows('programIcons', 'BIRTHDAY')).toHaveLength(PROGRAM_ICON_ROWS.other);
        expect(rows('faq', 'WEDDING')).toHaveLength(FAQ_ROWS);
        for (const row of [...rows('program', 'WEDDING'), ...rows('programIcons', 'BAPTISM'), ...rows('faq', 'WEDDING')]) {
            const { id: _id, icon: _icon, ...fields } = row;
            expect(leaves(fields)).toEqual([]);
        }
    });

    it('has no headings without a language, and never sample words', () => {
        const { items, ...headings } = createSection('accommodation', 'WEDDING', undefined, NO_COPY).data as { items: Record<string, unknown>[] };
        expect(leaves(headings)).toEqual([]);
        expect(items.flatMap(({ id: _id, ...fields }) => leaves(fields))).toEqual([]);
    });

    it('gives every new section and item its own id', () => {
        const first = createSection('faq', 'WEDDING');
        const second = createSection('faq', 'WEDDING');
        expect(first.id).not.toBe(second.id);
        const itemIds = [first, second].flatMap((section) => (section.type === 'faq' ? section.data.items.map((item) => item.id) : []));
        expect(new Set(itemIds).size).toBe(4);
    });
});
