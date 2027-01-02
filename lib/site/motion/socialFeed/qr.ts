import { type Frame, keyframes } from '@/lib/site/motion/keyframes';

// Without StoryWall: the photos fade as messages pile up on them.
const LOST = 14;
export const lostPhoto = (delay: number) =>
    keyframes(
        [
            [0, 'rotate(var(--r))', 1],
            [8, 'rotate(var(--r))', 1],
            [55, 'translate(var(--dx),2cqw) rotate(calc(var(--r) * 1.5))', 0.55],
            [88, 'translate(var(--dx),2cqw) rotate(calc(var(--r) * 1.5))', 0.55],
            [97, 'rotate(var(--r))', 1],
            [100, 'rotate(var(--r))', 1],
        ],
        { delay, duration: LOST, rest: { opacity: 0.45, transform: 'rotate(var(--r))' } },
    );
export const LOST_SHAKE = keyframes(
    [
        [0, 'none'],
        [49, 'none'],
        [50, 'translateX(-3px)'],
        [51, 'translateX(3px)'],
        [52, 'translateX(-3px)'],
        [53, 'translateX(3px)'],
        [54, 'translateX(-3px)'],
        [55, 'translateX(3px)'],
        [56, 'translateX(-1px)'],
        [57, 'none'],
        [100, 'none'],
    ],
    { duration: LOST, ease: 'linear' },
);
export const message = (start: number) =>
    keyframes(
        [
            [0, 'translateY(-3cqw) scale(.7)', 0],
            [start, 'translateY(-3cqw) scale(.7)', 0],
            [start + 1.58, 'scale(1.06)', 1],
            [start + 2.86, 'none', 1],
            [92, 'none', 1],
            [96, 'scale(.94)', 0],
            [100, 'scale(.94)', 0],
        ],
        { duration: LOST },
    );

// With StoryWall: a guest scans, eight photos fly into the album, three steps light up in turn.
const SCAN = 12;
const FIRST_PHOTO = 15.83;
const PHOTO_EVERY = 5.17;
const TILT = [-9, 8, -6, 10];
export const QR_SCAN_LIGHT = keyframes(
    [
        [0, 'translateY(-110%)'],
        [7, 'translateY(200%)'],
        [14, 'translateY(-110%)'],
        [100, 'translateY(-110%)'],
    ],
    { duration: SCAN, ease: 'linear', rest: { transform: 'translateY(-110%)' } },
);
export const QR_SCAN_FRAME = keyframes(
    [
        [0, 'scale(1.3)', 0],
        [13, 'scale(1.3)', 0],
        [16, 'scale(1.14)', 1],
        [21, 'none', 1],
        [60, 'none', 1],
        [68, 'none', 0],
        [100, 'none', 0],
    ],
    { duration: SCAN },
);
export const ALBUM_BUMP = keyframes(
    [
        [0, 'none'],
        [61, 'none'],
        [63, 'scale(1.03)'],
        [66, 'none'],
        [100, 'none'],
    ],
    { duration: SCAN },
);
export function albumPhoto(index: number) {
    const start = FIRST_PHOTO + index * PHOTO_EVERY;
    return keyframes(
        [
            [0, 'translate(var(--x),var(--y)) scale(.2)', 0],
            [start, 'translate(var(--x),var(--y)) scale(.2)', 0],
            [start + 1.25, 'translate(var(--x),var(--y)) scale(.62)', 1, [0.5, 0, 0.8, 0.6]],
            [
                start + 5.17,
                `translate(calc(var(--x) * .45),calc(var(--y) * .45 + var(--v))) rotate(${TILT[index % TILT.length]}deg) scale(1.02)`,
                1,
                [0.2, 0.4, 0.4, 1],
            ],
            [start + 9.17, 'scale(1.1)', 1],
            [start + 11.25, 'none', 1],
            [94, 'none', 1],
            [98, 'none', 0],
            [100, 'none', 0],
        ],
        { duration: SCAN },
    );
}
export const ALBUM_PLAY = keyframes(
    [
        [0, 'scale(0)', 0],
        [61, 'scale(0)', 0],
        [64, 'scale(1.25)', 1],
        [66, 'none', 1],
        [94, 'none', 1],
        [98, 'none', 0],
        [100, 'none', 0],
    ],
    { duration: SCAN },
);
// The album's count, one number per photo that lands. The last one stays.
export function albumCount(index: number, last: number) {
    const from = index === 0 ? 0 : 20 + index * PHOTO_EVERY;
    const until = index === last ? 98 : 25 + index * PHOTO_EVERY;
    const shown: Frame[] =
        index === 0
            ? [[0, null, 1]]
            : [
                  [0, null, 0],
                  [from, null, 0],
                  [from + 0.17, null, 1],
              ];
    return keyframes(
        [
            ...shown,
            [until, null, 1],
            [until + 0.17, null, 0],
            ...(index === 0
                ? ([
                      [98, null, 0],
                      [98.2, null, 1],
                      [100, null, 1],
                  ] as const)
                : ([[100, null, 0]] as const)),
        ],
        {
            duration: SCAN,
            rest: { opacity: index === last ? 1 : 0 },
        },
    );
}

// [starts, ends]: when the line to the next step fills, in percent.
export const stepLine = (axis: 'X' | 'Y', start: number, end: number) =>
    keyframes(
        [
            [0, `scale${axis}(0)`, 1],
            [start, `scale${axis}(0)`, 1],
            [end, `scale${axis}(1)`, 1],
            [95, `scale${axis}(1)`, 1],
            [99, `scale${axis}(1)`, 0],
            [100, `scale${axis}(0)`, 0],
        ],
        { duration: SCAN },
    );
const STEP_TURNS: { grow: readonly Frame[]; glow: readonly Frame[] }[] = [
    {
        grow: [
            [0, 'scale(1.14)'],
            [14, 'scale(1.14)'],
            [18, 'none'],
            [96, 'none'],
            [100, 'scale(1.14)'],
        ],
        glow: [
            [0, null, 1],
            [14, null, 1],
            [18, null, 0],
            [96, null, 0],
            [100, null, 1],
        ],
    },
    {
        grow: [
            [0, 'none'],
            [14, 'none'],
            [18, 'scale(1.14)'],
            [57, 'scale(1.14)'],
            [62, 'none'],
            [100, 'none'],
        ],
        glow: [
            [0, null, 0],
            [14, null, 0],
            [18, null, 1],
            [58, null, 1],
            [63, null, 0],
            [100, null, 0],
        ],
    },
    {
        grow: [
            [0, 'none'],
            [58, 'none'],
            [62, 'scale(1.22)'],
            [65, 'scale(1.14)'],
            [93, 'scale(1.14)'],
            [98, 'none'],
            [100, 'none'],
        ],
        glow: [
            [0, null, 0],
            [58, null, 0],
            [63, null, 1],
            [94, null, 1],
            [99, null, 0],
            [100, null, 0],
        ],
    },
];
export const stepGrow = (index: number) => keyframes(STEP_TURNS[index].grow, { duration: SCAN });
// The coral copy of a step's title.
export const stepGlow = (index: number) => keyframes(STEP_TURNS[index].glow, { duration: SCAN, rest: { opacity: 0 } });

// What happens on each of the guests' photos in turn.
const REACT = 9.75;
export const photoLift = (delay: number) =>
    keyframes(
        [
            [0, 'none'],
            [3, 'none'],
            [8, 'translateY(-10px) scale(1.035)'],
            [28, 'translateY(-10px) scale(1.035)'],
            [34, 'none'],
            [100, 'none'],
        ],
        { delay, duration: REACT },
    );
export const photoComment = (delay: number) =>
    keyframes(
        [
            [0, 'scale(.4)', 0],
            [7, 'scale(.4)', 0],
            [10, 'scale(1.08)', 1],
            [12, 'none', 1],
            [29, 'none', 1],
            [33, 'translateY(-8px) scale(.96)', 0],
            [100, 'translateY(-8px) scale(.96)', 0],
        ],
        { delay, duration: REACT, rest: { opacity: 0 } },
    );
export const photoReaction = (delay: number) =>
    keyframes(
        [
            [0, 'scale(.3)', 0],
            [9, 'scale(.3)', 0],
            [11, 'translate(0px,-12px) scale(var(--s))', 1],
            [18, 'translate(var(--w),-70px) rotate(12deg) scale(var(--s))', 0.95],
            [26, 'translate(calc(var(--w) * -.6),-150px) rotate(-10deg) scale(var(--s))', 0],
            [100, 'translate(calc(var(--w) * -.6),-150px) rotate(-10deg) scale(var(--s))', 0],
        ],
        { delay, duration: REACT, rest: { opacity: 0 } },
    );

// The example's numbers count up like an odometer: one wheel per digit.
const COUNT = 26;
const ROLL = 3.66;
export const LIVE_PULSE = keyframes(
    [
        [0, 'scale(1)', 0.55],
        [80, 'scale(3)', 0],
        [100, 'scale(3)', 0],
    ],
    { duration: 1.6, ease: 'easeOut', rest: { opacity: 0 } },
);
export const COUNT_FADE = keyframes(
    [
        [0, null, 0],
        [3, null, 1],
        [95, null, 1],
        [99, null, 0],
        [100, null, 0],
    ],
    { duration: COUNT, ease: 'easeInOut' },
);
// `starts`: when the wheel turns to its next digit, in percent. It has one digit more than it has turns.
export function wheel(starts: readonly number[]) {
    const up = (turns: number) => `translateY(${-(turns * 100) / (starts.length + 1)}%)`;
    return keyframes(
        [
            [0, up(0)],
            ...starts.flatMap((start, turns): Frame[] => [
                [start, up(turns)],
                [start + ROLL, up(turns + 1)],
            ]),
            [100, up(starts.length)],
        ],
        { duration: COUNT, ease: [0.45, 0, 0.2, 1], rest: { transform: up(starts.length) } },
    );
}
