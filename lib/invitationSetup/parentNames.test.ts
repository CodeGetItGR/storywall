import { describe, expect, it } from 'vitest';

import { joinParents, splitParents } from '@/lib/invitationSetup/parentNames';

describe("a partner's parents, one text on the invitation", () => {
    it.each([
        [['Νίκος', 'Ελένη'], 'Νίκος & Ελένη'],
        [['Νίκος ', ' Ελένη'], 'Νίκος & Ελένη'],
        [['', ' Ελένη '], 'Ελένη '],
        [['Νίκος', ''], 'Νίκος'],
        [['', ' '], ''],
    ] as const)('joins %j', (names, text) => expect(joinParents(names)).toBe(text));

    it.each([
        ['Νίκος & Ελένη Παππά', ['Νίκος', 'Ελένη Παππά']],
        ['Νίκος&Ελένη', ['Νίκος', 'Ελένη']],
        ['Νίκος', ['Νίκος', '']],
        ['Ελένη ', ['', 'Ελένη']],
        ['', ['', '']],
        [' ', ['', '']],
        ['Νίκος & Ελένη & Άννα', ['Νίκος', 'Ελένη & Άννα']],
    ] as const)('splits %s', (text, names) => expect(splitParents(text)).toEqual(names));

    it.each([
        ['Νίκος', 'Ελένη'],
        ['Νίκος', ''],
        ['', 'Ελένη'],
        ['', ''],
    ] as const)('gives each name its own field back: %j, %j', (dad, mom) => expect(splitParents(joinParents([dad, mom]))).toEqual([dad, mom]));
});
