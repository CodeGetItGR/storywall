import { describe, expect, it } from 'vitest';

import { sectionCopy, sectionHinter } from '@/lib/invitation/__fixtures__/sectionStart';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { cssString, sectionHint } from '@/lib/invitation/sectionHints';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const make = (type: NewSectionType, eventType: string) => createSection(type, eventType, undefined, sectionCopy('el'));

function rowIds(section: ReturnType<typeof make>): string[] {
    return 'items' in section.data ? (section.data.items as { id: string }[]).map((item) => item.id) : [];
}

describe('section hints (KAN-294)', () => {
    it("shows the invitation's wording for the event type, in the host's language", () => {
        const invitation = make('invitation', 'WEDDING');
        expect(sectionHinter('el', 'WEDDING')(invitation, 'text')).toBe(el.SectionStart.hints.invitationWedding);
        expect(sectionHinter('el', 'BAPTISM')(invitation, 'text')).toBe(el.SectionStart.hints.invitationBaptism);
        expect(sectionHinter('en', 'BIRTHDAY')(invitation, 'text')).toBe(en.SectionStart.hints.invitationOther);
    });

    it("gives each schedule row the old sample row's time and words, by event type", () => {
        const wedding = make('program', 'WEDDING');
        const [first, , third] = rowIds(wedding);
        const hint = sectionHinter('en', 'WEDDING');
        expect(hint(wedding, `items.${first}.time`)).toBe('16:30');
        expect(hint(wedding, `items.${first}.label`)).toBe(en.SectionStart.hints.program.weddingCeremony);
        expect(hint(wedding, `items.${third}.label`)).toBe(en.SectionStart.hints.program.dancing);

        const baptism = make('program', 'BAPTISM');
        const [baptismFirst] = rowIds(baptism);
        expect(sectionHinter('el', 'BAPTISM')(baptism, `items.${baptismFirst}.label`)).toBe(el.SectionStart.hints.program.baptismCeremony);
    });

    it('describes the schedule with icons, and has no hint for a row past the sample ones', () => {
        const section = make('programIcons', 'BIRTHDAY');
        const [first, second] = rowIds(section);
        const hint = sectionHinter('el', 'BIRTHDAY');
        expect(hint(section, `items.${first}.description`)).toBe(el.SectionStart.hints.program.welcomingGuests);
        expect(hint(section, `items.${second}.description`)).toBeUndefined();
        expect(hint(section, 'items.someone-else.label')).toBeUndefined();
    });

    it('asks the FAQ the two old sample questions', () => {
        const faq = make('faq', 'WEDDING');
        const [first, second] = rowIds(faq);
        const hint = sectionHinter('en', 'WEDDING');
        expect(hint(faq, `items.${first}.question`)).toBe(en.SectionStart.hints.faqQuestion1);
        expect(hint(faq, `items.${second}.answer`)).toBe(en.SectionStart.hints.faqAnswer2);
    });

    // Saved without them before 2026-12-27: the host saw empty boxes with nothing to say what they were for.
    it("says what the couple's empty lines are", () => {
        const couple = make('coupleProfiles', 'WEDDING');
        const hint = sectionHinter('el', 'WEDDING');
        expect(hint(couple, 'partnerA.role')).toBe(el.SectionStart.text.bride);
        expect(hint(couple, 'partnerB.role')).toBe(el.SectionStart.text.groom);
        expect(hint(couple, 'partnerB.familyLabel')).toBe(el.SectionStart.text.family);
        expect(hint(couple, 'partnerB.familyNames')).toBe(el.SectionStart.hints.parentsNames);
    });

    it("hints the contact's phone, a partner's too, and nothing for a heading", () => {
        const hint = sectionHinter('el', 'BAPTISM');
        expect(hint(make('contact', 'BAPTISM'), 'phone')).toBe(el.SectionStart.hints.phone);
        expect(hint(make('contact', 'BAPTISM'), 'sms')).toBe(el.SectionStart.hints.phone);
        expect(hint(make('coupleContact', 'WEDDING'), 'partnerA.phone')).toBe(el.SectionStart.hints.phone);
        expect(hint(make('contact', 'BAPTISM'), 'title')).toBeUndefined();
        expect(hint(make('gift', 'BAPTISM'), 'iban')).toBe(el.SectionStart.hints.iban);
    });

    it('names a hint by key, or by a time that reads the same in every language', () => {
        const program = make('program', 'WEDDING');
        const [first] = rowIds(program);
        expect(sectionHint(program, `items.${first}.time`, 'WEDDING')).toEqual({ time: '16:30' });
        expect(sectionHint(make('rsvp', 'WEDDING'), 'deadline', 'WEDDING')).toEqual({ key: 'rsvpDeadline' });
        expect(sectionHint(make('dressCode', 'WEDDING'), 'note', 'WEDDING')).toBeUndefined();
    });

    it('writes a hint as a CSS string, quotes and line breaks too', () => {
        expect(cssString('a "b"\nc\\')).toBe('"a \\"b\\"\\A c\\\\"');
    });
});
