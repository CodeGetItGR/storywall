import { describe, expect, it } from 'vitest';

import { joinParents, splitParents } from '@/lib/invitationSetup/parentNames';

describe("a partner's parents, one text on the invitation", () => {
    it.each([
        [['Νίκος', 'Ελένη'], 'Νίκος & Ελένη'],
        [['Νίκος ', ' Ελένη'], 'Νίκος & Ελένη'],
        [['', 'Ελένη'], 'Ελένη'],
        [['Νίκος', ''], 'Νίκος'],
        [['', ' '], ''],
    ] as const)('joins %j', (names, text) => expect(joinParents(names)).toBe(text));

    it.each([
        ['Νίκος & Ελένη Παππά', ['Νίκος', 'Ελένη Παππά']],
        ['Νίκος&Ελένη', ['Νίκος', 'Ελένη']],
        ['Νίκος', ['Νίκος', '']],
        ['', ['', '']],
        ['Νίκος & Ελένη & Άννα', ['Νίκος', 'Ελένη & Άννα']],
    ] as const)('splits %s', (text, names) => expect(splitParents(text)).toEqual(names));
});
