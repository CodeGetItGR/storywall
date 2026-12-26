// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { parseTrial, TRIAL_GOAL, trialCount, updateTrial, validateAffected } from './affectedOnly.mjs';

const result = (extra = {}) => ({ everything: null, predicted: 4, total: 100, misses: [], traceDrift: [], reasons: { code: 4 }, ...extra });
const MISS = 'ui-button--primary--en--mobile';

describe('validateAffected', () => {
    it('accepts a trial result, and no result at all', () => {
        expect(validateAffected(result({ misses: [MISS] }))).toEqual(result({ misses: [MISS] }));
        expect(validateAffected(undefined)).toBeUndefined();
    });

    it('rejects ids that are not capture ids, and counts that are not counts', () => {
        expect(() => validateAffected(result({ misses: ['<img src=x>'] }))).toThrow('misses');
        expect(() => validateAffected(result({ predicted: -1 }))).toThrow('predicted');
        expect(() => validateAffected(result({ everything: 'x'.repeat(300) }))).toThrow('reason');
        expect(() => validateAffected([])).toThrow('invalid');
    });
});

describe('updateTrial', () => {
    const start = parseTrial('');

    it('counts each PR once', () => {
        let trial = updateTrial(start, { pr: 1, sha: 'a', affected: result() });
        trial = updateTrial(trial, { pr: 1, sha: 'b', affected: result() });
        trial = updateTrial(trial, { pr: 2, sha: 'c', affected: result() });
        expect(trial.counted).toEqual([1, 2]);
    });

    it('starts again after a miss, even on a PR already counted', () => {
        let trial = updateTrial(start, { pr: 1, sha: 'a', affected: result() });
        trial = updateTrial(trial, { pr: 1, sha: 'b', affected: result({ misses: [MISS] }) });
        expect(trial).toEqual({ counted: [], lastMiss: { pr: 1, sha: 'b', misses: [MISS] } });
    });

    it("doesn't count a run that predicted everything, or one with no result", () => {
        expect(updateTrial(start, { pr: 1, sha: 'a', affected: result({ everything: 'CSS not tied to a class changed' }) })).toBe(start);
        expect(updateTrial(start, { pr: 1, sha: 'a', affected: undefined })).toBe(start);
    });

    it('stops the count at the goal', () => {
        const trial = { counted: Array.from({ length: TRIAL_GOAL + 2 }, (_, index) => index + 1), lastMiss: null };
        expect(trialCount(trial)).toBe(TRIAL_GOAL);
    });
});

describe('parseTrial', () => {
    it('starts from nothing when the file is missing or broken', () => {
        expect(parseTrial('')).toEqual({ counted: [], lastMiss: null });
        expect(parseTrial('{"counted":["x"]}')).toEqual({ counted: [], lastMiss: null });
        expect(parseTrial('{"counted":[3,4]}')).toEqual({ counted: [3, 4], lastMiss: null });
    });
});
