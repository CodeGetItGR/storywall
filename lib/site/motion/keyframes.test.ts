import { describe, expect, it } from 'vitest';

import { atRate, delayed, heldKeyframes, keyframes } from '@/lib/site/motion/keyframes';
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

describe('heldKeyframes', () => {
    it('stands still through a pause', () => {
        const move = heldKeyframes(
            [
                [[0, 25], null, 0],
                [26, null, 1],
                [100, null, 1],
            ],
            { duration: 10, ease: 'easeInOut' },
        );
        expect(move.animate).toEqual({ opacity: [0, 0, 1, 1] });
        expect(move.transition).toEqual({
            opacity: { duration: 10, delay: 0, repeat: Infinity, times: [0, 0.25, 0.26, 1], ease: ['easeInOut', 'easeInOut', 'easeInOut'] },
        });
    });

    it('gives opacity and transform their own times, held to both ends', () => {
        const move = heldKeyframes(
            [
                [10, 'scale(1.2)', 0],
                [50, null, 1],
                [90, 'scale(1)'],
            ],
            { duration: 4, ease: 'linear' },
        );
        expect(move.animate).toEqual({ opacity: [0, 0, 1, 1], transform: ['scale(1.2)', 'scale(1.2)', 'scale(1)', 'scale(1)'] });
        expect(move.transition).toMatchObject({ opacity: { times: [0, 0.1, 0.5, 1] }, transform: { times: [0, 0.1, 0.9, 1] } });
    });

    it('rests as told when the cycle ends elsewhere, without showing it while it plays', () => {
        const move = heldKeyframes(
            [
                [0, 'scale(1)', 1],
                [100, 'scale(2)', 0],
            ],
            { duration: 10, ease: 'linear', rest: { opacity: 1 } },
        );
        expect(finishedState(move)).toEqual({ opacity: 1, transform: 'scale(2)' });
        expect(move.animate.opacity).toEqual([1, 0, 1]);
        expect(move.transition.opacity?.times).toEqual([0, 0.99999, 1]);
    });

    it('keeps a function that stands twice in every step', () => {
        const move = heldKeyframes(
            [
                [0, 'translate(1px,1px) translate(-50%,-50%)'],
                [100, 'translate(9px,9px) translate(-50%,-50%)'],
            ],
            { duration: 1, ease: 'linear' },
        );
        expect(move.animate.transform).toEqual(['translate(1px,1px) translate(-50%,-50%)', 'translate(9px,9px) translate(-50%,-50%)']);
    });
});
