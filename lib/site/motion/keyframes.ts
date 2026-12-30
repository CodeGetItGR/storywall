import type { SiteMove } from '@/lib/site/motion/types';

export type Curve = 'linear' | 'easeInOut' | 'easeOut' | 'easeIn' | readonly [number, number, number, number];

// One step: how far in (percent), the transform, the opacity, and the curve towards the next step. `null` leaves
// that part to the steps around it.
export type Frame = readonly [at: number, transform: string | null, opacity?: number | null, curve?: Curve];

type Part = { delay: number; duration: number; ease: Curve[]; repeat: number; times: number[] };
type Rest = { opacity?: number; transform?: string };
export type KeyframesMove = Omit<SiteMove, 'transition'> & { transition: { opacity?: Part; transform?: Part } };

// The curve a browser uses when none is named.
const CSS_EASE: Curve = [0.25, 0.1, 0.25, 1];

const IDENTITY: Record<string, string> = { translate: '0px,0px', translateX: '0px', translateY: '0px', scale: '1', scaleX: '1', scaleY: '1' };

// "translateY(2px) scale(calc(var(--s) * 2))" as [name, value] pairs.
function functionsOf(transform: string): [string, string][] {
    if (transform === 'none') return [];
    const found: [string, string][] = [];
    let depth = 0;
    let name = '';
    let value = '';
    for (const letter of transform) {
        if (letter === ')') depth -= 1;
        if (depth > 0) value += letter;
        else if (letter === ')') {
            found.push([name.trim(), value]);
            name = '';
            value = '';
        } else if (letter !== '(') name += letter;
        if (letter === '(') depth += 1;
    }
    return found;
}

// The same functions in every step, in one order. A step that lacks one gets the value that does nothing.
function sameFunctions(transforms: string[]): string[] {
    const steps = transforms.map(functionsOf);
    const orders = new Set(steps.map((step) => step.map(([name]) => name).join(' ')));
    // Already alike. One function may stand there twice.
    if (orders.size === 1 && steps[0].length > 0) return steps.map((step) => step.map(([name, value]) => `${name}(${value})`).join(' '));
    const names = [...new Set(steps.flatMap((step) => step.map(([name]) => name)))];
    if (names.length === 0) names.push('translateY');
    return steps.map((step) => {
        const values = Object.fromEntries(step);
        return names.map((name) => `${name}(${values[name] ?? IDENTITY[name] ?? '0deg'})`).join(' ');
    });
}

// A movement from steps, as the boards write them. It repeats without end unless `repeat` says otherwise. It rests visible and in place unless `rest` says otherwise.
export function keyframes(
    frames: readonly Frame[],
    {
        delay = 0,
        duration,
        ease = CSS_EASE,
        repeat = Infinity,
        rest,
    }: { delay?: number; duration: number; ease?: Curve; repeat?: number; rest?: Rest },
): KeyframesMove {
    const part = (times: number[], curves: (Curve | undefined)[]): Part => ({
        delay,
        duration,
        ease: curves.slice(0, -1).map((curve) => curve ?? ease),
        repeat,
        times,
    });
    const animate: SiteMove['animate'] = {};
    const transition: KeyframesMove['transition'] = {};

    const moved = frames.filter((frame) => frame[1] !== null);
    if (moved.length > 0) {
        const steps = sameFunctions([...moved.map((frame) => frame[1] as string), rest?.transform ?? 'none']);
        const isAtRest = steps.at(-1) === steps.at(-2);
        animate.transform = isAtRest ? steps.slice(0, -1) : steps;
        const times = moved.map((frame) => frame[0] / 100);
        const curves = moved.map((frame) => frame[3]);
        transition.transform = isAtRest ? part(times, curves) : part([...times, 1], [...curves, undefined]);
    }

    const faded = frames.filter((frame) => frame[2] !== null && frame[2] !== undefined);
    if (faded.length > 0) {
        const steps = faded.map((frame) => frame[2] as number);
        const end = rest?.opacity ?? 1;
        const times = faded.map((frame) => frame[0] / 100);
        const curves = faded.map((frame) => frame[3]);
        const isAtRest = steps.at(-1) === end;
        animate.opacity = isAtRest ? steps : [...steps, end];
        transition.opacity = isAtRest ? part(times, curves) : part([...times, 1], [...curves, undefined]);
    }

    return { animate, transition };
}

// A step that may be a pause, from one percentage to another. Its curve is the movement's.
export type HeldFrame = readonly [at: number | readonly [number, number], transform: string | null, opacity?: number | null];

// Just before the end: a resting value of its own takes the last instant, which a repeat never draws.
const BEFORE_END = 0.99999 * 100;

type Point<T> = readonly [at: number, value: T];

function toBothEnds<T>(points: Point<T>[], resting: T | undefined): Point<T>[] {
    if (points.length === 0) return points;
    const all = [...points];
    if (all[0][0] > 0) all.unshift([0, all[0][1]]);
    const [end, last] = all[all.length - 1];
    if (end < 100) all.push([100, last]);
    if (resting !== undefined && resting !== last) all[all.length - 1] = [BEFORE_END, last];
    return all;
}

// A movement whose steps hold: the first and the last value reach both ends of the cycle, and it rests on its last step
// unless `rest` says otherwise.
export function heldKeyframes(
    frames: readonly HeldFrame[],
    { rest = {}, ...options }: { delay?: number; duration: number; ease: Curve; rest?: Rest },
): KeyframesMove {
    const pointsOf = <T>(value: (frame: HeldFrame) => T | null | undefined): Point<T>[] =>
        frames.flatMap((frame) => {
            const found = value(frame);
            return found === null || found === undefined ? [] : [frame[0]].flat().map((at): Point<T> => [at as number, found]);
        });
    const transforms = toBothEnds(
        pointsOf((frame) => frame[1]),
        rest.transform,
    );
    const opacities = toBothEnds(
        pointsOf((frame) => frame[2]),
        rest.opacity,
    );
    return keyframes(
        [...transforms.map(([at, transform]): Frame => [at, transform]), ...opacities.map(([at, opacity]): Frame => [at, null, opacity])],
        { ...options, rest: { opacity: rest.opacity ?? opacities.at(-1)?.[1], transform: rest.transform ?? transforms.at(-1)?.[1] } },
    );
}

function retimed(move: KeyframesMove, change: (part: Part) => Partial<Part>): KeyframesMove {
    const { opacity, transform } = move.transition;
    return {
        ...move,
        transition: {
            ...(opacity && { opacity: { ...opacity, ...change(opacity) } }),
            ...(transform && { transform: { ...transform, ...change(transform) } }),
        },
    };
}

// The same movement, `seconds` later. Below zero it starts part of the way in.
export function delayed(move: KeyframesMove, seconds: number): KeyframesMove {
    return retimed(move, ({ delay }) => ({ delay: delay + seconds }));
}

// The same movement `rate` times as fast, begun `start` seconds in.
export function atRate(move: KeyframesMove, rate: number, start: number): KeyframesMove {
    return retimed(move, ({ delay, duration }) => ({ delay: (delay - start) / rate, duration: duration / rate }));
}
