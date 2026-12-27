import { describe, expect, it } from 'vitest';

import { calendarIcs, calendarLinks } from '@/lib/invitation/calendarLinks';
import { contactLinks } from '@/lib/invitation/contactLinks';
import { COUNTDOWN_ZERO, countdownParts } from '@/lib/invitation/countdown';
import { calendarMonth, dateDisplayModel, dateFieldIsTitle, dateFieldIsUpper, isoParts, upperWithoutAccents } from '@/lib/invitation/dateDisplay';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import { contactVars, countdownVars, faqVars, fieldTextRole, footerTextCss } from '@/lib/invitation/sectionCss';

const ctx = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, (id) => `https://cdn.test/${id}`);
const dateData = SAMPLE_SECTIONS.date.data;

describe('dateDisplayModel', () => {
    it('reads the date from iso and keeps the host labels', () => {
        const model = dateDisplayModel(dateData);
        expect(model).toMatchObject({ lang: 'el', year: 2026, monthIndex: 6, dayNum: 12, monthName: 'Ιούλιος', weekday: 'Κυριακή' });
        expect(model.monthGenitive).toBe('Ιουλίου');
    });

    it('fills empty labels in the invitation language', () => {
        const model = dateDisplayModel({ ...dateData, displayLanguage: 'en', month: '', monthName: '', monthNumber: '', periodLabel: undefined });
        expect(model.monthName).toBe('July');
        expect(model.monthNumber).toBe('07');
        expect(model.periodLabel).toBe('IN THE EVENING');
    });

    // The owner's words and hours, 2026-12-25.
    it.each([
        ['00:30', 'ΤΟ ΒΡΑΔΥ', 'IN THE EVENING'],
        ['04:59', 'ΤΟ ΒΡΑΔΥ', 'IN THE EVENING'],
        ['05:00', 'ΤΟ ΠΡΩΙ', 'IN THE MORNING'],
        ['11:30', 'ΤΟ ΠΡΩΙ', 'IN THE MORNING'],
        ['12:00', 'ΤΟ ΜΕΣΗΜΕΡΙ', 'IN THE AFTERNOON'],
        ['14:59', 'ΤΟ ΜΕΣΗΜΕΡΙ', 'IN THE AFTERNOON'],
        ['15:00', 'ΤΟ ΑΠΟΓΕΥΜΑ', 'IN THE AFTERNOON'],
        ['17:59', 'ΤΟ ΑΠΟΓΕΥΜΑ', 'IN THE AFTERNOON'],
        ['18:00', 'ΤΟ ΑΠΟΓΕΥΜΑ', 'IN THE EVENING'],
        ['19:59', 'ΤΟ ΑΠΟΓΕΥΜΑ', 'IN THE EVENING'],
        ['20:00', 'ΤΟ ΒΡΑΔΥ', 'IN THE EVENING'],
    ])('names the time of day at %s', (time, el, en) => {
        const data = { ...dateData, iso: `2027-08-29T${time}`, periodLabel: undefined };
        expect(dateDisplayModel({ ...data, displayLanguage: 'el' }).periodLabel).toBe(el);
        expect(dateDisplayModel({ ...data, displayLanguage: 'en' }).periodLabel).toBe(en);
    });

    it("keeps the host's own words for the time of day", () => {
        expect(dateDisplayModel({ ...dateData, iso: '2027-08-29T11:30', periodLabel: 'ΝΩΡΙΣ' }).periodLabel).toBe('ΝΩΡΙΣ');
    });

    it('rejects a malformed iso', () => {
        expect(isoParts('12/07/2026')).toBeUndefined();
    });
});

describe('upperWithoutAccents', () => {
    it('drops Greek accents and final sigma', () => {
        expect(upperWithoutAccents('Κυριακής Ιουλίου')).toBe('ΚΥΡΙΑΚΗΣ ΙΟΥΛΙΟΥ');
    });
});

describe('calendarMonth', () => {
    it('starts Greek weeks on Monday and marks the event day', () => {
        const { headings, cells } = calendarMonth(dateDisplayModel(dateData));
        expect(headings[0]).toBe('ΔΕΥ');
        expect(cells).toHaveLength(42);
        // 1 July 2026 is a Wednesday: two days of June come first.
        expect(cells.slice(0, 3).map((cell) => [cell.value, cell.adjacent])).toEqual([
            [29, true],
            [30, true],
            [1, false],
        ]);
        expect(cells.filter((cell) => cell.event).map((cell) => cell.value)).toEqual([12]);
    });

    it('starts English weeks on Monday too', () => {
        const { headings, cells } = calendarMonth(dateDisplayModel({ ...dateData, displayLanguage: 'en' }));
        expect(headings).toEqual(['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']);
        expect(cells[2]).toEqual({ value: 1, adjacent: false, event: false });
    });
});

describe('date field classes', () => {
    it('knows title and capital fields', () => {
        expect(dateFieldIsTitle('date-preset-number')).toBe(true);
        expect(dateFieldIsTitle('date-preset-label')).toBe(false);
        expect(dateFieldIsUpper('date-preset-label')).toBe(true);
    });
});

describe('calendarLinks', () => {
    it('builds floating two-hour links', () => {
        const links = calendarLinks('2026-07-12T18:00', 'Our event');
        expect(links?.google).toContain('text=Our%20event&dates=20260712T180000/20260712T200000');
        expect(links?.outlook).toContain('enddt=2026-07-12T20%3A00%3A00');
        expect(links?.yahoo).toContain('st=20260712T180000&dur=0200');
    });

    it('rolls a late event into the next day', () => {
        expect(calendarLinks('2026-12-31T23:30', 'x')?.google).toContain('dates=20261231T233000/20270101T013000');
    });

    // Without its time zone, a guest in Berlin would get eight in the evening there, an hour after it begins in Athens.
    it.each(['2027-05-09T20:00:00+03:00', '2027-05-09T17:00:00Z', '2027-05-09T17:00:00.000Z'])(
        'gives %s to every calendar as the same moment',
        (iso) => {
            const links = calendarLinks(iso, 'x');
            expect(links?.google).toContain('dates=20270509T170000Z/20270509T190000Z');
            expect(links?.outlook).toContain('startdt=2027-05-09T17%3A00%3A00Z&enddt=2027-05-09T19%3A00%3A00Z');
            expect(links?.yahoo).toContain('st=20270509T170000Z&dur=0200');
            expect(calendarIcs(iso, 'x')).toContain('DTSTART:20270509T170000Z\r\nDTEND:20270509T190000Z\r\n');
        },
    );

    it('has no links without a valid date', () => {
        for (const iso of ['', '2027-13-09T20:00:00Z']) {
            expect(calendarLinks(iso, 'x')).toBeUndefined();
            expect(calendarIcs(iso, 'x')).toBeUndefined();
        }
    });

    it('escapes the ics summary', () => {
        const ics = calendarIcs('2026-07-12T18:00', 'A, B; C');
        expect(ics).toContain('SUMMARY:A\\, B\\; C');
        expect(ics).toContain('DTEND:20260712T200000');
    });
});

describe('countdownParts', () => {
    it('counts down to the local date', () => {
        const now = new Date('2026-07-10T16:30:15').getTime();
        expect(countdownParts('2026-07-12T18:00', now)).toEqual({ days: '2', hours: '01', mins: '29', secs: '45' });
    });

    it('stops at zero once the date has passed', () => {
        expect(countdownParts('2026-07-12T18:00', new Date('2026-08-01T00:00').getTime())).toEqual({
            days: '0',
            hours: '00',
            mins: '00',
            secs: '00',
        });
        expect(countdownParts(undefined, 0)).toBe(COUNTDOWN_ZERO);
    });
});

describe('contactLinks', () => {
    it('returns only filled-in links, ready to open', () => {
        const fields = {
            phone: '+30 690 000 0000',
            sms: '',
            email: ' a@b.gr ',
            facebook: '',
            instagram: 'instagram.com/x',
            tiktok: 'https://tiktok.com/@x',
        };
        expect(contactLinks(fields)).toEqual([
            { key: 'phone', href: 'tel:+306900000000' },
            { key: 'email', href: 'mailto:a@b.gr' },
            { key: 'instagram', href: 'https://instagram.com/x' },
            { key: 'tiktok', href: 'https://tiktok.com/@x' },
        ]);
    });
});

describe('section css', () => {
    it('gives headings and names the title font', () => {
        expect(fieldTextRole('h3', 'contact-title')).toBe('title');
        expect(fieldTextRole('span', 'couple-name')).toBe('title');
        expect(fieldTextRole('p', 'faq-a')).toBe('body');
    });

    it('sets only the variables a section fills in', () => {
        expect(countdownVars(SAMPLE_SECTIONS.countdown.data, 'normal', ctx)).toMatchObject({ '--cd-size': '44px', '--cd-color': '#2f2b2d' });
        expect(faqVars(SAMPLE_SECTIONS.faq.data, 'normal', ctx)).toMatchObject({ '--faq-border-width': '1px' });
        expect(contactVars(undefined)).toBeUndefined();
    });

    it("keeps a section's own font, also under a font pairing", () => {
        const paired = { ...ctx, presetMode: true };
        expect(contactVars({ font: 'Lora' })).toEqual({ '--contact-font': 'Lora' });
        expect(footerTextCss({ ...SAMPLE_SECTIONS.footer.data, font: 'Lora' }, 'normal', paired)?.fontFamily).toBe('Lora');
    });
});
