import { describe, expect, it } from 'vitest';

import { loopOf } from '@/lib/site/motion/frames';
import { finishedState } from '@/lib/site/motion/types';

describe('loopOf', () => {
    it('turns the steps of a cycle into values and times', () => {
        const move = loopOf({
            seconds: 10,
            ease: 'easeInOut',
            steps: [
                [[0, 25], 0],
                [26, 1],
                [100, 1],
            ],
        });
        expect(move.animate).toEqual({ opacity: [0, 0, 1, 1] });
        expect(move.transition).toEqual({
            opacity: { duration: 10, delay: 0, repeat: Infinity, times: [0, 0.25, 0.26, 1], ease: ['easeInOut', 'easeInOut', 'easeInOut'] },
        });
    });

    it('gives opacity and transform their own times, held to both ends', () => {
        const move = loopOf({
            seconds: 4,
            ease: 'linear',
            steps: [
                [10, 0, 'scale(1.2)'],
                [50, 1],
                [90, null, 'scale(1)'],
            ],
        });
        expect(move.animate).toEqual({ opacity: [0, 0, 1, 1], transform: ['scale(1.2)', 'scale(1.2)', 'scale(1)', 'scale(1)'] });
        expect(move.transition).toMatchObject({ opacity: { times: [0, 0.1, 0.5, 1] }, transform: { times: [0, 0.1, 0.9, 1] } });
    });

    it('rests as told when the cycle ends elsewhere, without showing it while it plays', () => {
        const move = loopOf({
            seconds: 10,
            ease: 'linear',
            rest: { opacity: 1 },
            steps: [
                [0, 1, 'scale(1)'],
                [100, 0, 'scale(2)'],
            ],
        });
        expect(finishedState(move)).toEqual({ opacity: 1, transform: 'scale(2)' });
        expect(move.animate.opacity).toEqual([1, 0, 1]);
        const times = (move.transition as unknown as { opacity: { times: number[] } }).opacity.times;
        expect(times[1]).toBeGreaterThan(0.9999);
        expect(times[1]).toBeLessThan(1);
    });
});
