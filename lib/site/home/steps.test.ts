import { describe, expect, it } from 'vitest';

import { loopSteps } from '@/lib/site/home/steps';
import { finishedState } from '@/lib/site/motion/types';

const PING = [
    [0, { opacity: 0, transform: 'scale(0.5)' }],
    [20, { opacity: 1 }, 'easeOut'],
    [60, { transform: 'scale(1)' }],
    [80, { opacity: 1 }],
    [100, { opacity: 0, transform: 'scale(1)' }],
] as const;

describe('loopSteps', () => {
    it('gives each value its own times, so a step may leave one out', () => {
        const { animate, transition } = loopSteps(10, PING);
        expect(animate).toEqual({ opacity: [0, 1, 1, 0], transform: ['scale(0.5)', 'scale(1)', 'scale(1)'] });
        expect(transition).toMatchObject({
            opacity: { times: [0, 0.2, 0.8, 1], ease: ['easeInOut', 'easeOut', 'easeInOut'], duration: 10, repeat: Infinity, delay: 0 },
            transform: { times: [0, 0.6, 1], ease: ['easeInOut', 'easeInOut'] },
        });
    });

    it('starts and ends where the picture is complete', () => {
        const move = loopSteps(10, PING, { rest: 70 });
        expect(finishedState(move)).toEqual({ opacity: 1, transform: 'scale(1)' });
        expect(move.animate.opacity).toEqual([1, 1, 0, 0, 1, 1]);
        const opacity = (move.transition as unknown as Record<string, { times: number[]; ease: string[] }>).opacity;
        expect(opacity.times.map((time) => Number(time.toFixed(3)))).toEqual([0, 0.1, 0.3, 0.3, 0.5, 1]);
        expect(opacity.ease).toEqual(['linear', 'easeInOut', 'linear', 'easeInOut', 'linear']);
    });

    it('refuses to rest in the middle of a movement', () => {
        expect(() => loopSteps(10, PING, { rest: 10 })).toThrow();
    });
});
