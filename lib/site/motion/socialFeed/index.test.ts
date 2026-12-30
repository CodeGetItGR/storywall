import { describe, expect, it } from 'vitest';

import { feedMove, type FeedPlay } from '@/lib/site/motion/socialFeed';
import { finishedState } from '@/lib/site/motion/types';

const PLAYS: FeedPlay[] = [
    ['float', 6.2, -3.6],
    ['storyPicture', 0, 3, -1.2],
    ['storyPicture', 2, 3, 0],
    ['storyBar', 1, 2, 0],
    ['commentIn', 10],
    ['message', 5.71],
    ['albumPhoto', 7],
    ['albumCount', 0, 8],
    ['albumCount', 8, 8],
    ['stepGrow', 2],
    ['wheel', [4.81, 16.17]],
    ['dashTurn', 0, 1.4],
    ['dashTurn', 3, 1.4],
    ['answerCard', 1.67, 20],
    ['numberFlash', [24.22, 33.39]],
    ['numberStep', null, 24.22],
    ['numberStep', 24.22, null],
    ['drift', 'float', 0, true],
    ['eventReaction', 2],
    ['folderPhoto', 0],
    'PHONE_BUZZ',
    'YES_PRESS',
    ['repost', 'hearts', 2.68],
];

describe('feedMove', () => {
    it.each(PLAYS.map((play) => [JSON.stringify(play), play] as const))('%s steps forward in time, from 0 to 1', (_, play) => {
        const { animate, transition } = feedMove(play);
        for (const [key, part] of Object.entries(transition)) {
            expect(part.times[0]).toBe(0);
            expect(part.times.at(-1)).toBe(1);
            expect(part.times).toEqual([...part.times].sort((a, b) => a - b));
            expect(part.times).toHaveLength((animate[key as 'opacity'] as unknown as unknown[]).length);
            expect(part.ease).toHaveLength(part.times.length - 1);
        }
    });

    it('shows the last number of a count when nothing moves', () => {
        const shown = Array.from({ length: 9 }, (_, index) => finishedState(feedMove(['albumCount', index, 8])).opacity);
        expect(shown).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1]);
        expect(finishedState(feedMove(['wheel', [4.81, 16.17]]))).toEqual({ transform: 'translateY(-66.66666666666667%)' });
    });

    it('shows the first picture of a story when nothing moves', () => {
        expect([0, 1, 2].map((index) => finishedState(feedMove(['storyPicture', index, 3, 0])).opacity)).toEqual([1, 0, 0]);
    });
});
