import { describe, expect, it } from 'vitest';

import { nextSampleStart } from '@/lib/themeFeed';

describe('nextSampleStart', () => {
    it("is the sample's day and hour, this year while it is at least a month away", () => {
        expect(nextSampleStart(new Date('2027-01-05T00:00:00Z'))).toBe('2027-07-12T15:00:00.000Z');
        expect(nextSampleStart(new Date('2027-06-12T14:00:00Z'))).toBe('2027-07-12T15:00:00.000Z');
    });

    it('is next year once it is less than a month away or over', () => {
        expect(nextSampleStart(new Date('2027-06-20T00:00:00Z'))).toBe('2028-07-12T15:00:00.000Z');
        expect(nextSampleStart(new Date('2026-12-30T00:00:00Z'))).toBe('2027-07-12T15:00:00.000Z');
    });
});
