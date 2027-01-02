import { describe, expect, it } from 'vitest';

import { finishedState, moveFrames } from '@/lib/site/motion/types';

describe('finishedState', () => {
    it('is where a move ends', () => {
        expect(finishedState({ initial: { opacity: 0 }, animate: { opacity: 1, transform: 'scale(1)' }, transition: {} })).toEqual({
            opacity: 1,
            transform: 'scale(1)',
        });
    });

    it('is the last step of a list of steps', () => {
        expect(finishedState({ animate: { opacity: [0.9, 0], transform: ['none', 'scale(2.1)'] }, transition: {} })).toEqual({
            opacity: 0,
            transform: 'scale(2.1)',
        });
    });
});

describe('moveFrames', () => {
    it('starts a single value from the initial one, so a repeat has somewhere to go back to', () => {
        expect(moveFrames({ initial: { transform: 'scale(.6)' }, animate: { transform: 'scale(1)', opacity: [0, 1] }, transition: {} })).toEqual({
            transform: ['scale(.6)', 'scale(1)'],
            opacity: [0, 1],
        });
    });

    it('leaves a value with no initial one alone', () => {
        expect(moveFrames({ animate: { opacity: 1 }, transition: {} })).toEqual({ opacity: 1 });
    });
});
