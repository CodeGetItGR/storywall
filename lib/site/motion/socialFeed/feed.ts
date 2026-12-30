import { type Curve, delayed, keyframes } from '@/lib/site/motion/keyframes';

// What floats around a picture.
const FLOAT_FRAMES = [
    [0, 'translate(0px,0px) rotate(0deg)'],
    [25, 'translate(3px,-8px) rotate(2deg)'],
    [50, 'translate(0px,-14px) rotate(0deg)'],
    [75, 'translate(-3px,-7px) rotate(-2deg)'],
    [100, 'translate(0px,0px) rotate(0deg)'],
] as const;
export const float = (duration = 6.5, delay = 0) => keyframes(FLOAT_FRAMES, { delay, duration, ease: 'easeInOut' });

// Posts: the photo breathes, a heart pops on it, the heart below fills and the count goes from 64 to 65.
export const POST_ZOOM = keyframes(
    [
        [0, 'none'],
        [50, 'scale(1.045)'],
        [100, 'none'],
    ],
    { duration: 9, ease: 'easeInOut' },
);
export const POST_HEART = keyframes(
    [
        [0, 'scale(.3)', 0],
        [24, 'scale(.3)', 0],
        [27, 'scale(1.15)', 1],
        [29, 'none', 1],
        [35, 'none', 1],
        [40, 'translateY(-26px) scale(1.1)', 0],
        [100, 'translateY(-26px) scale(1.1)', 0],
    ],
    { duration: 9, rest: { opacity: 0 } },
);
export const LIKE_ICON = keyframes(
    [
        [0, 'none', 0],
        [26, 'none', 0],
        [28, 'scale(1.4)', 1],
        [31, 'none', 1],
        [95, 'none', 1],
        [100, 'none', 0],
    ],
    { duration: 9, rest: { opacity: 0 } },
);
export const LIKE_COUNT = keyframes(
    [
        [0, 'none'],
        [28, 'none'],
        [33, 'translateY(-50%)'],
        [95, 'translateY(-50%)'],
        [100, 'none'],
    ],
    { duration: 9, ease: [0.5, 0, 0.2, 1] },
);

// Stories: `count` pictures share one turn. Each one grows a little while it shows, and its bar fills.
const STORY_SECONDS = 3.5;
export function storyPicture(index: number, count: number, delay: number) {
    const start = (index * 100) / count;
    const end = ((index + 1) * 100) / count;
    const isFirst = index === 0;
    const isLast = index === count - 1;
    return keyframes(
        [
            ...(isFirst
                ? []
                : ([
                      [0, 'scale(1.06)', 0],
                      [start - 0.01, 'scale(1.06)', 0],
                  ] as const)),
            [start, 'scale(1.06)', 1],
            [end, 'scale(1.15)', 1],
            ...(isLast
                ? []
                : ([
                      [end + 0.01, 'scale(1.15)', 0],
                      [100, 'scale(1.15)', 0],
                  ] as const)),
        ],
        { delay, duration: count * STORY_SECONDS, ease: 'linear', rest: { opacity: isFirst ? 1 : 0 } },
    );
}
export function storyBar(index: number, count: number, delay: number) {
    const start = (index * 100) / count;
    const end = ((index + 1) * 100) / count;
    return keyframes(
        [
            ...(index === 0 ? [] : ([[0, 'scaleX(0)']] as const)),
            [start, 'scaleX(0)'],
            [end, 'scaleX(1)'],
            ...(index === count - 1 ? [] : ([[100, 'scaleX(1)']] as const)),
        ],
        { delay, duration: count * STORY_SECONDS, ease: 'linear', rest: { transform: index === 0 ? 'none' : 'scaleX(0)' } },
    );
}

// Comments: three arrive one after the other; the bride's dots come first.
const BUBBLE: Curve = [0.34, 1.4, 0.64, 1];
export const commentIn = (start: number) =>
    keyframes(
        [
            [0, 'translateY(16px) scale(.94)', 0],
            [start, 'translateY(16px) scale(.94)', 0],
            [start + 4, 'none', 1],
            [95, 'none', 1],
            [99, 'none', 0],
            [100, 'none', 0],
        ],
        { duration: 13, ease: BUBBLE },
    );
export const REPLY_DOTS = keyframes(
    [
        [0, null, 1],
        [35, null, 1],
        [37, null, 0],
        [100, null, 0],
    ],
    { duration: 13, rest: { opacity: 0 } },
);
export const REPLY_TEXT = keyframes(
    [
        [0, null, 0],
        [36, null, 0],
        [39, null, 1],
        [100, null, 1],
    ],
    { duration: 13 },
);
const DOT = keyframes(
    [
        [0, 'none', 0.5],
        [30, 'translateY(-6px)', 1],
        [60, 'none', 0.5],
        [100, 'none', 0.5],
    ],
    { duration: 1, ease: 'easeInOut', rest: { opacity: 0.5 } },
);
export const replyDot = (index: number) => delayed(DOT, index * 0.15);

// Repost: the feed scrolls, and each photo flies to its social network.
const REPOST = 11;
export const REPOST_SCROLL = keyframes(
    [
        [0, 'none'],
        [14, 'none'],
        [21, 'translateY(calc(var(--u) * -37.9))'],
        [35, 'translateY(calc(var(--u) * -37.9))'],
        [43, 'translateY(calc(var(--u) * -75.8))'],
        [92, 'translateY(calc(var(--u) * -75.8))'],
        [99, 'translateY(calc(var(--u) * -113.7))'],
        [100, 'translateY(calc(var(--u) * -113.7))'],
    ],
    { duration: REPOST, ease: [0.6, 0, 0.2, 1] },
);
const REPOST_FLIGHT = keyframes(
    [
        [0, 'translate(var(--x),var(--y)) scale(var(--z))', 0],
        [4, 'translate(var(--x),var(--y)) scale(calc(var(--z) * 1.06))', 1, [0.5, 0, 0.8, 0.6]],
        [13, 'translate(calc(var(--x) * .5),calc(var(--y) * .5 + var(--up))) rotate(9deg) scale(var(--h))', 1, [0.2, 0.4, 0.4, 1]],
        [22, 'scale(1.07)', 1],
        [26, 'none', 1],
        [92, 'none', 1],
        [98, 'none', 0],
        [100, 'none', 0],
    ],
    { duration: REPOST },
);
const REPOST_LIKE = keyframes(
    [
        [0, 'scale(0)', 0],
        [24, 'scale(0)', 0],
        [29, 'scale(1.5)', 1],
        [33, 'none', 1],
        [92, 'none', 1],
        [98, 'none', 0],
        [100, 'none', 0],
    ],
    { duration: REPOST },
);
const rise = (x: number, y: number, turn: number, size = 'var(--s)') =>
    `translate(calc(var(--k) * var(--w) * ${x}),calc(var(--k) * ${y})) rotate(${turn}deg) scale(${size})`;
const GROWN = 'calc(var(--s) * 1.15)';
const REPOST_HEARTS = keyframes(
    [
        [0, 'scale(.3)', 0],
        [27, 'scale(.3)', 0],
        [29, rise(0.3, -2.5, 0), 1],
        [35, rise(1.15, -9, 12), 0.95],
        [42, rise(0.8, -18, -10, GROWN), 0],
        [42.01, 'scale(.3)', 0],
        [49, 'scale(.3)', 0],
        [51, rise(0.5, -2.5, 0), 1],
        [57, rise(0.9, -9, -12), 0.95],
        [64, rise(1.3, -18, 10, GROWN), 0],
        [100, rise(1.3, -18, 10, GROWN), 0],
    ],
    { duration: REPOST, rest: { opacity: 0 } },
);
const REPOST_MOVES = { flight: REPOST_FLIGHT, like: REPOST_LIKE, hearts: REPOST_HEARTS };
// The three networks do the same, each a little after the one before.
export const repost = (move: keyof typeof REPOST_MOVES, seconds: number) => delayed(REPOST_MOVES[move], seconds);
