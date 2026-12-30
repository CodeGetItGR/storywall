import type { Easing } from 'framer-motion';

import type { SiteMove } from '@/lib/site/motion/types';

// A step of a cycle: when (percent; two for a pause), opacity, transform. Null or missing: that value isn't set here.
export type LoopStep = readonly [at: number | readonly [number, number], opacity: number | null, transform?: string];

type LoopCycle = {
    seconds: number;
    // Between every two steps, as in CSS.
    ease: Easing;
    delay?: number;
    // What to show when nothing moves, if it isn't the last step.
    rest?: { opacity?: number; transform?: string };
    steps: readonly LoopStep[];
};

type Point<T> = [at: number, value: T];

// Just before the end: the resting value takes the last instant, which a repeat never draws.
const BEFORE_END = 0.99999;

// A repeating movement written as percentages, the way the boards write theirs.
export function loopOf({ seconds, ease, delay = 0, rest = {}, steps }: LoopCycle): SiteMove {
    const animate: Record<string, unknown> = {};
    const transition: Record<string, unknown> = {};

    function add<T>(name: 'opacity' | 'transform', points: Point<T>[], resting: T | undefined) {
        if (points.length === 0) return;
        const all = toBothEnds(points, resting);
        animate[name] = all.map(([, value]) => value);
        transition[name] = { duration: seconds, delay, repeat: Infinity, times: all.map(([at]) => at), ease: all.slice(1).map(() => ease) };
    }

    add('opacity', pointsOf(steps, 1), rest.opacity);
    add('transform', pointsOf(steps, 2), rest.transform);
    return { animate, transition } as SiteMove;
}

function pointsOf<I extends 1 | 2>(steps: readonly LoopStep[], index: I): Point<NonNullable<LoopStep[I]>>[] {
    return steps.flatMap((step) => {
        const value = step[index];
        if (value === null || value === undefined) return [];
        return [step[0]].flat().map((at): Point<NonNullable<LoopStep[I]>> => [(at as number) / 100, value]);
    });
}

function toBothEnds<T>(points: Point<T>[], resting: T | undefined): Point<T>[] {
    const all = [...points];
    if (all[0][0] > 0) all.unshift([0, all[0][1]]);
    const last = all[all.length - 1];
    if (last[0] < 1) all.push([1, last[1]]);
    if (resting === undefined || resting === last[1]) return all;
    all[all.length - 1] = [BEFORE_END, last[1]];
    return [...all, [1, resting]];
}
