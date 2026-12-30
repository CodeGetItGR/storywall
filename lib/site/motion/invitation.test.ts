import { describe, expect, it } from 'vitest';

import * as moves from '@/lib/site/motion/invitation';
import { finishedState, type SiteMove } from '@/lib/site/motion/types';

const isMove = (value: unknown): value is SiteMove => typeof value === 'object' && value !== null && 'animate' in value;
const all: [string, SiteMove][] = Object.entries(moves).flatMap(([name, value]): [string, SiteMove][] => {
    if (isMove(value)) return [[name, value]];
    if (typeof value === 'object') return Object.entries(value).map(([key, move]): [string, SiteMove] => [`${name}.${key}`, move as SiteMove]);
    return [];
});

describe('the invitation page movements', () => {
    it.each(all)('%s has a time for each step and only moves opacity and transform', (_, move) => {
        const { animate, transition } = move;
        expect(Object.keys(animate).every((key) => key === 'opacity' || key === 'transform')).toBe(true);
        const times = (transition as { times?: number[] }).times;
        if (!times) return;
        expect([times[0], times.at(-1)]).toEqual([0, 1]);
        expect([...times].sort((a, b) => a - b)).toEqual(times);
        for (const steps of Object.values(animate)) expect(steps).toHaveLength(times.length);
    });

    it.each(all)('%s keeps the same functions in every transform, so the steps blend', (_, { animate }) => {
        const steps = [animate.transform ?? []].flat() as string[];
        const shapes = new Set(steps.map((step) => step.replace(/-?[\d.]+/g, '0')));
        expect(shapes.size).toBeLessThanOrEqual(1);
    });

    // The screens show the end of each story, so what is drawn over them is gone when nothing moves.
    it('rests with every cover and pointer gone', () => {
        for (const move of [...Object.values(moves.RSVP_COUNT), ...Object.values(moves.REPLY), ...Object.values(moves.EDITOR)]) {
            expect(finishedState(move).opacity).toBe(0);
        }
    });

    it('floats each icon of the hero on its own time', () => {
        const move = moves.heroFloat(6.2, 2.7);
        expect(move.transition).toMatchObject({ duration: 6.2, delay: -2.7 });
        expect(finishedState(move).transform).toBe('translate(0px, 0px) rotate(0deg)');
    });
});
