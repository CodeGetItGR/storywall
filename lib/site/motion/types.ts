import type { TargetAndTransition, Transition } from 'framer-motion';

// One movement as data. Only `opacity` and whole `transform` strings move (never x, y or scale on their own), so
// the graphics card does the work.
export type SiteMove = {
    initial?: TargetAndTransition;
    animate: TargetAndTransition;
    transition: Transition;
};

// How a movement looks once it is over: what the server sends, and what reduced motion and the pause button show.
export function finishedState({ animate }: SiteMove): TargetAndTransition {
    return Object.fromEntries(Object.entries(animate).map(([key, value]) => [key, Array.isArray(value) ? value.at(-1) : value]));
}

// The steps of a movement that repeats. A single value gets its initial one as the first step, because the piece
// rests in its finished state and would otherwise have nowhere to start from.
export function moveFrames({ initial, animate }: SiteMove): TargetAndTransition {
    const from: Record<string, unknown> = { ...initial };
    return Object.fromEntries(
        Object.entries(animate).map(([key, value]) => [key, !Array.isArray(value) && from[key] !== undefined ? [from[key], value] : value]),
    );
}
