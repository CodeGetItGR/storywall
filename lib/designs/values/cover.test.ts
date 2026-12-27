import { describe, expect, it } from 'vitest';

import { coverValues } from '@/lib/designs/values/cover';

const WORDS = { invite: { el: 'Σας προσκαλώ στη βάπτισή μου', en: 'You are invited to my baptism' } };
const EVENT = { title: 'Ευάγγελος', startAt: '2027-05-09T20:00:00+03:00', timeZone: 'Europe/Athens', place: 'Ξωκλήσι' };

// Some languages put a space there that never breaks.
const plain = (text: string | undefined) => text?.replace(/\s/g, ' ');
const shown = (event: Partial<typeof EVENT>, lang: 'el' | 'en' = 'el', words = WORDS) => {
    const { texts } = coverValues({ ...EVENT, ...event }, words, lang);
    return Object.fromEntries(Object.entries(texts).map(([name, text]) => [name, plain(text.shown)]));
};

describe('coverValues', () => {
    it('writes the date and the time out in the guest’s language, with the design’s own words', () => {
        expect(shown({})).toEqual({
            title: 'Ευάγγελος',
            date: 'Κυριακή 9 Μαΐου 2027',
            time: '8:00 μ.μ.',
            place: 'Ξωκλήσι',
            invite: 'Σας προσκαλώ στη βάπτισή μου',
        });
        const english = shown({}, 'en');
        // Node and browsers differ about a comma after the day.
        expect(english.date?.replace(',', '')).toBe('Sunday 9 May 2027');
        expect([english.time, english.title, english.invite]).toEqual(['8:00 pm', 'Ευάγγελος', 'You are invited to my baptism']);
    });

    it('says when it is where the event is, not where the guest is', () => {
        const startAt = '2027-05-08T21:00:00Z';
        expect(shown({ startAt })).toMatchObject({ date: 'Κυριακή 9 Μαΐου 2027', time: '12:00 π.μ.' });
        expect(shown({ startAt, timeZone: 'America/New_York' })).toMatchObject({ date: 'Σάββατο 8 Μαΐου 2027', time: '5:00 μ.μ.' });
    });

    it.each([null, 'soon'])('has no date and no time while the event has none (%s)', (startAt) => {
        const texts = shown({ startAt } as Partial<typeof EVENT>);
        expect([texts.title, texts.date, texts.time]).toEqual(['Ευάγγελος', undefined, undefined]);
    });

    it('has no place while the event has none', () => {
        expect(shown({ place: null } as unknown as Partial<typeof EVENT>).place).toBeUndefined();
    });

    it('has no list', () => {
        expect(coverValues(EVENT, WORDS, 'el').items).toEqual([]);
    });
});
