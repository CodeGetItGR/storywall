import { describe, expect, it } from 'vitest';

import { formatEventTypesHash, isEventTypesHash, parseEventTypesHash } from '@/lib/adminEventTypesRouting';

describe('event types addresses', () => {
    it('knows its own addresses only', () => {
        expect(isEventTypesHash('#event-types')).toBe(true);
        expect(isEventTypesHash('#event-types/WEDDING/prices')).toBe(true);
        expect(isEventTypesHash('#event-types-old')).toBe(false);
        expect(isEventTypesHash('#plans/WEDDING')).toBe(false);
    });

    it('reads the list, a type and its tab', () => {
        expect(parseEventTypesHash('#event-types')).toEqual({ key: null, tab: 'prices' });
        expect(parseEventTypesHash('#event-types/BABY_SHOWER/prices')).toEqual({ key: 'BABY_SHOWER', tab: 'prices' });
    });

    it('opens the first tab for one it does not know, and the list for a broken address', () => {
        expect(parseEventTypesHash('#event-types/WEDDING/nothing')).toEqual({ key: 'WEDDING', tab: 'prices' });
        expect(parseEventTypesHash('#event-types/WEDDING')).toEqual({ key: 'WEDDING', tab: 'prices' });
        expect(parseEventTypesHash('#event-types/%E0%A4%A')).toEqual({ key: null, tab: 'prices' });
    });

    it('writes what it reads', () => {
        for (const hash of ['#event-types', '#event-types/WEDDING/prices']) expect(formatEventTypesHash(parseEventTypesHash(hash))).toBe(hash);
    });
});
