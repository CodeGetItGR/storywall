import { describe, expect, it } from 'vitest';

import type { DesignNode } from '@/lib/designs/format';
import { gameOptions, gameValues } from '@/lib/designs/values/game';

const WORDS = {
    ask: { el: 'Πόσα θα προλάβετε;', en: 'How many can you pop?' },
    result: { el: 'Σκάσατε {n} μπαλόνια!', en: 'You popped {n} balloons!' },
    resultOne: { el: 'Σκάσατε 1 μπαλόνι!', en: 'You popped 1 balloon!' },
    record: { el: 'Ρεκόρ: {n}', en: 'Best: {n}' },
    newRecord: { el: 'Νέο ρεκόρ!', en: 'New best!' },
    scoreWord: { el: 'μπαλόνια', en: 'balloons' },
    scoreWordOne: { el: 'μπαλόνι', en: 'balloon' },
};
const LEFT = 'Δευτερόλεπτα που απομένουν: {n}';
const over = (score: number, best: number, lang: 'el' | 'en' = 'el', isRecord = false) =>
    gameValues({ state: 'over', score, best, isRecord, seconds: 0 }, WORDS, lang, LEFT).texts.result.shown;

describe('gameValues', () => {
    it('says the result with the number, then the record in the same line', () => {
        expect(over(12, 15)).toBe('Σκάσατε 12 μπαλόνια! Ρεκόρ: 15');
        expect(over(12, 12, 'en')).toBe('You popped 12 balloons! Best: 12');
    });

    it('has a text of its own for exactly one', () => {
        expect(over(1, 1)).toBe('Σκάσατε 1 μπαλόνι! Ρεκόρ: 1');
        expect(over(1, 9, 'en')).toBe('You popped 1 balloon! Best: 9');
    });

    it('says when it is a new one, in the design’s words for it', () => {
        expect(over(12, 12, 'el', true)).toBe('Σκάσατε 12 μπαλόνια! Νέο ρεκόρ!');
        expect(over(1, 1, 'en', true)).toBe('You popped 1 balloon! New best!');
        const { newRecord: _, ...plain } = WORDS;
        const { texts } = gameValues({ state: 'over', score: 12, best: 12, isRecord: true, seconds: 0 }, plain, 'el', LEFT);
        expect(texts.result.shown).toBe('Σκάσατε 12 μπαλόνια! Ρεκόρ: 12');
    });

    it('has a word for exactly one beside the number, when the design has it', () => {
        const word = (score: number, words: typeof WORDS | Omit<typeof WORDS, 'scoreWordOne'> = WORDS) =>
            gameValues({ state: 'playing', score, best: 0, isRecord: false, seconds: 9 }, words, 'el', LEFT).texts.scoreWord.shown;
        expect([word(0), word(1), word(2)]).toEqual(['μπαλόνια', 'μπαλόνι', 'μπαλόνια']);
        const { scoreWordOne: _, ...plain } = WORDS;
        expect(word(1, plain)).toBe('μπαλόνια');
    });

    it('says no record before there is one', () => {
        expect(over(0, 0)).toBe('Σκάσατε 0 μπαλόνια!');
        expect(over(0, 3)).toBe('Σκάσατε 0 μπαλόνια! Ρεκόρ: 3');
    });

    it('writes the number wherever a design has it, and never the sign for it', () => {
        const twice = { ...WORDS, result: { el: '{n}! Ναι, {n}!', en: '{n}' }, resultOne: { el: 'Μόνο {n}', en: '{n}' } };
        const said = (score: number) =>
            gameValues({ state: 'over', score, best: 0, isRecord: false, seconds: 0 }, twice, 'el', LEFT).texts.result.shown;
        expect([said(7), said(1)]).toEqual(['7! Ναι, 7!', 'Μόνο 1']);
        expect(gameValues({ state: 'ready', score: 0, best: 0, isRecord: false, seconds: 20 }, WORDS, 'el', LEFT).texts.record.shown).toBe('');
        expect(gameValues({ state: 'over', score: 2, best: 4, isRecord: false, seconds: 0 }, WORDS, 'el', LEFT).texts.record.shown).toBe('Ρεκόρ: 4');
    });

    it('counts while a game runs, with a name for the seconds, and has no result yet', () => {
        const { texts, flags } = gameValues({ state: 'playing', score: 3, best: 8, isRecord: false, seconds: 17 }, WORDS, 'el', LEFT);
        expect(texts).toMatchObject({
            score: { shown: '3' },
            seconds: { shown: '17', timer: 'Δευτερόλεπτα που απομένουν: 17' },
            result: { shown: '' },
            ask: { shown: 'Πόσα θα προλάβετε;' },
        });
        expect(flags).toEqual(['playing']);
        for (const state of ['ready', 'over'] as const)
            expect(gameValues({ state, score: 0, best: 0, isRecord: false, seconds: 20 }, WORDS, 'el', LEFT).flags).toEqual([]);
    });
});

describe('gameOptions', () => {
    const look: DesignNode = { tag: 'button', marks: { item: '' } };
    const section = (seconds?: string): DesignNode => ({
        tag: 'section',
        children: [
            { tag: 'h2' },
            { tag: 'div', children: [{ tag: 'div', marks: { game: 'tap', ...(seconds && { seconds }) }, children: [look, look, look] }] },
        ],
    });

    it('reads how long a game lasts and how many looks there are, wherever the play area stands', () => {
        expect(gameOptions(section('45'))).toEqual({ seconds: 45, looks: 3 });
        expect(gameOptions(section())).toEqual({ seconds: 20, looks: 3 });
    });

    it('finds nothing to play without one', () => {
        expect(gameOptions({ tag: 'section' })).toEqual({ seconds: 20, looks: 0 });
        expect(gameOptions(undefined)).toEqual({ seconds: 20, looks: 0 });
    });
});
