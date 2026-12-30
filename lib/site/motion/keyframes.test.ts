import { describe, expect, it } from 'vitest';

import { atRate, delayed, keyframes } from '@/lib/site/motion/keyframes';
import { finishedState } from '@/lib/site/motion/types';

describe('keyframes', () => {
    it('gives every step a time and every stretch its own curve', () => {
        const move = keyframes(
            [
                [0, 'scale(1)'],
                [50, 'scale(1.2)', null, 'linear'],
                [100, 'scale(1)'],
            ],
            { duration: 4, ease: 'easeInOut' },
        );
        expect(move.animate).toEqual({ transform: ['scale(1)', 'scale(1.2)', 'scale(1)'] });
        expect(move.transition).toEqual({
            transform: { duration: 4, delay: 0, ease: ['easeInOut', 'linear'], repeat: Infinity, times: [0, 0.5, 1] },
        });
    });

    it('writes every step with the same functions, so each one can turn into the next', () => {
        const move = keyframes(
            [
                [0, 'translateY(16px) scale(.94)'],
                [50, 'none'],
                [80, 'translate(calc(var(--x) * .5),2px) rotate(9deg)'],
                [100, 'none'],
            ],
            { duration: 1 },
        );
        expect(move.animate.transform).toEqual([
            'translateY(16px) scale(.94) translate(0px,0px) rotate(0deg)',
            'translateY(0px) scale(1) translate(0px,0px) rotate(0deg)',
            'translateY(0px) scale(1) translate(calc(var(--x) * .5),2px) rotate(9deg)',
            'translateY(0px) scale(1) translate(0px,0px) rotate(0deg)',
        ]);
    });

    it('times opacity on its own when a step names only one of the two', () => {
        const move = keyframes(
            [
                [0, 'scale(.3)', 0],
                [15, null, 1],
                [100, 'scale(1)', 1],
            ],
            { duration: 2 },
        );
        expect(move.transition.transform).toMatchObject({ times: [0, 1] });
        expect(move.transition.opacity).toMatchObject({ times: [0, 0.15, 1] });
    });

    it('rests visible and in place, also when the last step is hidden', () => {
        const move = keyframes(
            [
                [0, 'translateY(9px)', 0],
                [50, 'none', 1],
                [100, 'none', 0],
            ],
            { duration: 2 },
        );
        expect(finishedState(move)).toEqual({ transform: 'translateY(0px)', opacity: 1 });
        expect(move.transition.opacity).toMatchObject({ times: [0, 0.5, 1, 1] });
    });

    it('can rest hidden, for what only shows while it moves', () => {
        const move = keyframes(
            [
                [0, 'none', 1],
                [100, 'scale(2)', 0],
            ],
            { duration: 2, rest: { opacity: 0 } },
        );
        expect(finishedState(move)).toEqual({ transform: 'scale(1)', opacity: 0 });
    });

    it('plays once when asked to', () => {
        const { transition } = keyframes(
            [
                [0, 'none', 0],
                [100, 'none', 1],
            ],
            { duration: 1, repeat: 0 },
        );
        expect(transition.opacity?.repeat).toBe(0);
    });
});

describe('delayed and atRate', () => {
    const move = keyframes(
        [
            [0, 'none', 1],
            [100, 'scale(2)', 1],
        ],
        { duration: 6 },
    );

    it('starts a move later, or part of the way in', () => {
        expect(delayed(move, -1.5).transition.transform).toMatchObject({ delay: -1.5, duration: 6 });
    });

    it('plays a scene faster and from a later moment', () => {
        expect(atRate(delayed(move, 2), 2, 0.5).transition.opacity).toMatchObject({ delay: 0.75, duration: 3 });
    });
});
