import { describe, expect, it } from 'vitest';

import { looksOf } from '@/lib/designs/looks';
import { wishesValues } from '@/lib/designs/values/wishes';

const WORDS = { hint: { el: 'Γράψτε', en: 'Write' } };
const wish = (id: string, guestName: string | null = id) => ({ id, guestName, message: `Ευχή ${id}` });
const wishes = (count: number) => Array.from({ length: count }, (_, index) => wish(`${count - index}`));
const draw = (all: Parameters<typeof wishesValues>[0], sent: readonly string[] = []) => wishesValues(all, sent, WORDS, 'el');

describe('the wishes', () => {
    it('stand as they came, the newest first, each with who wrote it', () => {
        const { items, texts } = draw([wish('new', 'Μαρία'), wish('old', 'Κώστας')]);
        expect(items.map(({ id, texts: { text, author } }) => [id, text.shown, author.shown])).toEqual([
            ['new', 'Ευχή new', 'Μαρία'],
            ['old', 'Ευχή old', 'Κώστας'],
        ]);
        expect(texts).toEqual({ hint: { shown: 'Γράψτε' } });
    });

    it('are five at most: a sixth takes the place of the oldest', () => {
        expect(draw(wishes(5)).items.map(({ id }) => id)).toEqual(['5', '4', '3', '2', '1']);
        expect(draw(wishes(6)).items.map(({ id }) => id)).toEqual(['6', '5', '4', '3', '2']);
    });

    it.each([null, '', '  '])('say nothing of a guest without a name (%j)', (guestName) => {
        expect(Object.keys(draw([wish('one', guestName)]).items[0].texts)).toEqual(['text']);
    });

    it('go whole to the design, which cuts a long one', () => {
        const message = 'ευχή '.repeat(60);
        expect(draw([{ ...wish('long'), message }]).items[0].texts.text.shown).toBe(message);
    });

    // One sent while another is still on its way doesn't take the mark, and with it the movement, off that one.
    it('mark every one that was sent here', () => {
        const marks = (sent: string[]) => draw(wishes(4), sent).items.map(({ fresh }) => Boolean(fresh));
        expect(marks(['4', '3'])).toEqual([true, true, false, false]);
        expect(marks([])).toEqual([false, false, false, false]);
    });

    describe('and their colours', () => {
        const looks = Array.from({ length: 5 }, () => ({ tag: 'div' as const, marks: { item: '' } }));
        const colours = (...drawn: Parameters<typeof draw>) => {
            const { items } = draw(...drawn);
            return Object.fromEntries(looksOf(items, looks).map((look, index) => [items[index].id, look]));
        };

        it('go in the order of the design’s looks, the first wish the first look', () => {
            for (const count of [1, 4, 5, 57]) expect(looksOf(draw(wishes(count)).items, looks)).toEqual([0, 1, 2, 3, 4].slice(0, count));
        });

        // A list that grows at its front would give each wish the next one's colour, and draw it from the start.
        it('stay when another is sent: that one gets the look before the first', () => {
            for (const count of [0, 1, 4, 5, 6]) {
                const sent: string[] = [];
                for (let all = count + 1; all <= count + 7; all += 1) {
                    const before = colours(wishes(all - 1), sent);
                    sent.unshift(`${all}`);
                    const after = colours(wishes(all), sent);
                    for (const id of Object.keys(before).filter((one) => one in after)) expect(after[id]).toBe(before[id]);
                    expect(after[all]).toBe((5 - (sent.length % 5)) % 5);
                }
            }
        });

        // The wishbook comes 20 at a time, so the list doesn't get longer.
        it('stay when only the newest are given', () => {
            const newest = (count: number) => wishes(count).slice(0, 20);
            const [before, after] = [colours(newest(57)), colours(newest(58), ['58'])];
            for (const id of ['57', '56', '55', '54']) expect(after[id]).toBe(before[id]);
        });
    });
});
