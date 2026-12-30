import { type Frame, keyframes } from '@/lib/site/motion/keyframes';

const RSVP = 18;

// One after the other the answers appear on the left, then fly into the list on the right. In percent: when each one
// appears, and when it leaves.
export const ANSWER_TIMES = {
    katerina: { appears: 1.67, leaves: 20 },
    petros: { appears: 4, leaves: 56.67 },
    maria: { appears: 6.33, leaves: 29.17 },
    theodora: { appears: 8.67, leaves: 38.33 },
    giorgos: { appears: 11, leaves: 47.5 },
} as const;
// When the answers land in the list, in the list's order.
export const LANDINGS = [24.22, 33.39, 42.56, 51.72, 60.89];

export const answerCard = (appears: number, leaves: number) =>
    keyframes(
        [
            [0, 'scale(.6)', 0],
            [appears, 'scale(.6)', 0],
            [appears + 1.22, 'scale(1.07)', 1],
            [appears + 2.33, 'none', 1],
            [leaves, 'none', 1, [0.5, 0, 0.7, 0.4]],
            [leaves + 2.22, 'translate(calc(var(--x) * .5),calc(var(--y) * .5 + var(--u))) rotate(6deg) scale(.72)', 1, [0.3, 0.5, 0.5, 1]],
            [leaves + 4.22, 'translate(var(--x),var(--y)) scale(.34)', 1],
            [leaves + 4.78, 'translate(var(--x),var(--y)) scale(.3)', 0],
            [100, 'translate(var(--x),var(--y)) scale(.3)', 0],
        ],
        { duration: RSVP },
    );

// The form's "Yes" is pressed for the first four answers, its "No" for the last one.
const press = (at: number): Frame[] => [
    [at - 0.5, 'none', 0],
    [at - 0.33, 'none', 0.4],
    [at + 4.67, 'scale(1.22,1.62)', 0],
    [at + 4.95, 'none', 0],
];
export const YES_PRESS = keyframes([[0, 'none', 0], ...LANDINGS.slice(0, 4).flatMap(press), [100, 'none', 0]], {
    duration: RSVP,
    ease: 'easeOut',
    rest: { opacity: 0 },
});
export const NO_PRESS = keyframes([[0, 'none', 0], ...press(LANDINGS[4]), [100, 'none', 0]], {
    duration: RSVP,
    ease: 'easeOut',
    rest: { opacity: 0 },
});
export const NO_CHOSEN = keyframes(
    [
        [0, null, 0],
        [59.78, null, 0],
        [60.44, null, 1],
        [92.22, null, 1],
        [95, null, 0],
        [100, null, 0],
    ],
    { duration: RSVP, rest: { opacity: 0 } },
);

const flash = (at: number): Frame[] => [
    [at - 0.55, null, 0],
    [at + 0.11, null, 1],
    [at + 6.34, null, 0],
];
export const rowFlash = (at: number) => keyframes([[0, null, 0], ...flash(at), [100, null, 0]], { duration: RSVP, rest: { opacity: 0 } });
export const chipPop = (at: number) =>
    keyframes(
        [
            [0, 'scale(.6)', 0],
            [at - 0.55, 'scale(.6)', 0],
            [at, 'scale(1.3)', 1],
            [at + 1.45, 'none', 1],
            [96, 'none', 1],
            [99, 'none', 0],
            [100, 'none', 0],
        ],
        { duration: RSVP },
    );

// The square of a number lights up at each answer that changes it.
export const numberFlash = (landings: readonly number[]) =>
    keyframes([[0, null, 0], ...landings.flatMap(flash), [100, null, 0]], { duration: RSVP, rest: { opacity: 0 } });
// One value of a number: it takes over at `from` and gives way at `until`. No `from` is the first, no `until` the last.
export function numberStep(from: number | null, until: number | null) {
    const comes: Frame[] =
        from === null
            ? [[0, 'none', 1]]
            : [
                  [0, 'translateY(60%) scale(.5)', 0],
                  [from, 'translateY(60%) scale(.5)', 0],
                  [from + 0.78, 'scale(1.75)', 1],
                  [from + 3.06, 'none', 1],
              ];
    const goes: Frame[] =
        until === null
            ? [
                  [99, 'none', 1],
                  [99.2, 'none', 0],
                  [100, 'none', 0],
              ]
            : [
                  [until, 'none', 1],
                  [until + 0.56, 'translateY(-50%) scale(.8)', 0],
                  [99, 'translateY(-50%) scale(.8)', 0],
                  [99.2, 'none', from === null ? 1 : 0],
                  [100, 'none', from === null ? 1 : 0],
              ];
    return keyframes([...comes, ...goes], { duration: RSVP, ease: 'linear', rest: { opacity: until === null ? 1 : 0 } });
}
// The green copy of a number that has just changed.
export const numberGlow = (from: number) =>
    keyframes(
        [
            [0, null, 1],
            [from + 3.06, null, 1],
            [from + 5.84, null, 0],
            [100, null, 0],
        ],
        { duration: RSVP, ease: 'linear', rest: { opacity: 0 } },
    );
export const plusOne = (at: number) =>
    keyframes(
        [
            [0, 'translateY(40%) scale(.6)', 0],
            [at, 'translateY(40%) scale(.6)', 0],
            [at + 1.06, 'none', 1],
            [at + 4.11, 'translateY(-25%)', 1],
            [at + 6.61, 'translateY(-95%)', 0],
            [100, 'translateY(-95%)', 0],
        ],
        { duration: RSVP, rest: { opacity: 0 } },
    );
