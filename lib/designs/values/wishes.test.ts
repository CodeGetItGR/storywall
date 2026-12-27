import { describe, expect, it } from 'vitest';

import { looksOf } from '@/lib/designs/looks';
import { wishesValues } from '@/lib/designs/values/wishes';

const WORDS = { hint: { el: 'Γράψτε', en: 'Write' } };
const wish = (id: string, guestName: string | null = id) => ({ id, guestName, message: `Ευχή ${id}` });
const wishes = (count: number) => Array.from({ length: count }, (_, index) => wish(`${count - index}`));
const draw = (all: Parameters<typeof wishesValues>[0], fresh: string | null = null) => wishesValues(all, fresh, WORDS, 'el');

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

    it('mark the one that was just sent', () => {
        expect(draw(wishes(3), '3').items.map(({ fresh }) => Boolean(fresh))).toEqual([true, false, false]);
        expect(draw(wishes(3)).items.some(({ fresh }) => fresh)).toBe(false);
    });

    // A list that grows at its front would give each wish the next one's colour, and draw it from the start.
    it('keep their colours when another comes in front', () => {
        const looks = Array.from({ length: 5 }, () => ({ tag: 'div' as const, marks: { item: '' } }));
        const colours = (count: number) => {
            const { items } = draw(wishes(count));
            return Object.fromEntries(looksOf(items, looks).map((look, index) => [items[index].id, look]));
        };
        for (const count of [1, 4, 5, 6, 11]) {
            const [before, after] = [colours(count), colours(count + 1)];
            for (const id of Object.keys(before).filter((one) => one in after)) expect(after[id]).toBe(before[id]);
        }
        expect(new Set(Object.values(colours(11))).size).toBe(5);
    });
});
