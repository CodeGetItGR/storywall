import { type Curve, type Frame, keyframes } from '@/lib/site/motion/keyframes';

// How long each event shows, in seconds.
export const EVENT_SECONDS = 9;

// What an event does once in its turn, then holds. Steps are in percent of the turn; it lasts a little longer, so it is
// still holding while the event leaves.
const HOLD = 1.2;
const once = (frames: readonly Frame[], ease: Curve) =>
    keyframes(
        frames.map(([at, transform, opacity]): Frame => [at === 100 ? 100 : at / HOLD, transform, opacity]),
        { duration: EVENT_SECONDS * HOLD, ease, repeat: 0 },
    );

// The ring around the chosen event fills in two halves.
export const RING_RIGHT = once(
    [
        [0, 'rotate(-180deg)'],
        [50, 'none'],
        [100, 'none'],
    ],
    'linear',
);
export const RING_LEFT = once(
    [
        [0, 'rotate(-180deg)'],
        [50, 'rotate(-180deg)'],
        [99.9, 'none'],
        [100, 'none'],
    ],
    'linear',
);

// The card, then the phone, tremble: `strength` in px, and turn in degrees per px.
const tremble = (start: number, step: number, strengths: readonly number[], turn: number): Frame[] => [
    [start, 'none'],
    ...strengths.map((strength, index): Frame => {
        const signed = index % 2 === 0 ? -strength : strength;
        return [start + step * (index + 1), `translateX(${signed}px) rotate(${(signed * turn).toFixed(3)}deg)`];
    }),
    [start + step * (strengths.length + 1), 'none'],
];
export const CARD_TREMBLE = keyframes([[0, 'none'], ...tremble(0.56, 0.777, [3, 3, 2.5, 2.5, 1.5, 1.5, 0.6], 0.05), [100, 'none']], {
    duration: EVENT_SECONDS,
    ease: 'linear',
});
const BUZZ = [2.5, 2.5, 2, 2, 1];
export const PHONE_BUZZ = keyframes(
    [[0, 'none'], ...tremble(45.56, 0.666, BUZZ, 0.16), ...tremble(52.22, 0.666, BUZZ, 0.16), ...tremble(58.89, 0.666, BUZZ, 0.16), [100, 'none']],
    { duration: EVENT_SECONDS, ease: 'linear' },
);

// What drifts up behind the text. `isFalling`: the same, downwards.
export function drift(kind: 'float' | 'tumble', delay: number, isFalling: boolean) {
    const up: Frame[] =
        kind === 'float'
            ? [
                  [0, 'translateY(0px) translateX(0px) rotate(-14deg)', 0],
                  [10, null, 0.75],
                  [50, 'translateY(-350px) translateX(16px) rotate(14deg)', null],
                  [85, null, 0.75],
                  [100, 'translateY(-700px) translateX(0px) rotate(-14deg)', 0],
              ]
            : [
                  [0, 'translateY(0px) translateX(0px) rotate(0deg)', 0],
                  [10, null, 0.8],
                  [50, 'translateY(-350px) translateX(22px) rotate(300deg)', null],
                  [85, null, 0.8],
                  [100, 'translateY(-700px) translateX(0px) rotate(620deg)', 0],
              ];
    const frames = isFalling ? up.map(([at, transform, opacity]): Frame => [100 - at, transform, opacity]).reverse() : up;
    return keyframes(frames, { delay, duration: 9, ease: 'linear', rest: { opacity: 0 } });
}

// The feed in the phone goes down to the post. `--fe`: how far.
const DOWN = 'translateY(var(--fe))';
const SCROLL_EASE: Curve = [0.5, 0, 0.2, 1];
export const FEED_SCROLL = once(
    [
        [0, 'none'],
        [25.55, 'none'],
        [41.1, DOWN],
        [100, DOWN],
    ],
    SCROLL_EASE,
);
// After a pick it goes down and back up again.
export const PICKED_SCROLL = keyframes(
    [
        [0, 'none'],
        [15, 'none'],
        [32, DOWN],
        [95, DOWN],
        [100, 'none'],
    ],
    { duration: 12, ease: SCROLL_EASE },
);

// The three reactions beside the phone, one after the other. After a pick they come together, and sooner.
const AWAY = 'translateY(16px) scale(.6)';
export const eventReaction = (index: number) => {
    const start = 45.55 + index * 6.67;
    return once(
        [
            [0, AWAY, 0],
            [start, AWAY, 0],
            [start + 5, 'none', 1],
            [100, 'none', 1],
        ],
        [0.34, 1.4, 0.64, 1],
    );
};
export const PICKED_REACTION = keyframes(
    [
        [0, AWAY, 0],
        [50, AWAY, 0],
        [100, 'none', 1],
    ],
    { duration: 1, ease: [0.34, 1.5, 0.64, 1], repeat: 0 },
);
