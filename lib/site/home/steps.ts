import type { Easing } from 'framer-motion';

import type { SiteMove } from '@/lib/site/motion/types';

// One step of a repeating movement: when (0 to 100), what it reaches, and how it leaves for the next step.
type StepValues = { opacity?: number; transform?: string };
export type Step = readonly [at: number, values: StepValues, ease?: Easing];

type StepOptions = {
    delay?: number;
    // How it moves between steps that don't say.
    ease?: Easing;
    // The moment the picture is complete. The loop starts and ends there, so the server's HTML, reduced motion and the
    // pause button show it.
    rest?: number;
};

type Frame = { at: number; value: number | string; ease: Easing };

// A repeating movement from a list of steps. A step may leave a value out: each one keeps its own times.
export function loopSteps(seconds: number, steps: readonly Step[], { delay = 0, ease = 'easeInOut', rest }: StepOptions = {}): SiteMove {
    const animate: Record<string, (number | string)[]> = {};
    const transition: Record<string, unknown> = {};

    for (const key of ['opacity', 'transform'] as const) {
        const frames = steps.flatMap(([at, values, stepEase]): Frame[] => {
            const value = values[key];
            return value === undefined ? [] : [{ at, value, ease: stepEase ?? ease }];
        });
        if (frames.length === 0) continue;
        const played = rest === undefined ? frames : startAt(frames, rest);
        animate[key] = played.map((frame) => frame.value);
        transition[key] = {
            delay,
            duration: seconds,
            ease: played.slice(0, -1).map((frame) => frame.ease),
            repeat: Infinity,
            times: played.map((frame) => frame.at / 100),
        };
    }

    return { animate, transition };
}

// The same loop, begun at another moment of it. The value has to be holding still there.
function startAt(frames: Frame[], rest: number): Frame[] {
    const before = frames.filter((frame) => frame.at <= rest);
    const after = frames.filter((frame) => frame.at > rest);
    const last = before.at(-1);
    if (!last || !after[0] || last.value !== after[0].value) throw new Error(`Nothing holds still at ${rest}%`);

    return [
        { at: 0, value: last.value, ease: 'linear' },
        ...after.map((frame, index) => ({ ...frame, at: frame.at - rest, ease: index === after.length - 1 ? ('linear' as const) : frame.ease })),
        ...before.map((frame, index) => ({
            ...frame,
            at: frame.at + 100 - rest,
            ease: index === before.length - 1 ? ('linear' as const) : frame.ease,
        })),
        { at: 100, value: last.value, ease: 'linear' },
    ];
}

// A piece growing into place, with a small overshoot.
export function popIn(
    delay: number,
    { from = 0.6, seconds = 0.7, overshoot = 1.4 }: { from?: number; seconds?: number; overshoot?: number } = {},
): SiteMove {
    return {
        initial: { opacity: 0, transform: `scale(${from})` },
        animate: { opacity: 1, transform: 'scale(1)' },
        transition: { delay, duration: seconds, ease: [0.34, overshoot, 0.64, 1] },
    };
}
