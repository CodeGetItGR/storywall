import type { SiteMove } from '@/lib/site/motion/types';

// The invitation page's movements, at the boards' times. Steps are percents of one round.

type Ease = 'linear' | 'easeInOut' | 'easeOut';
type Step = [percent: number, opacity: number, transform?: string];

// Pieces of one picture share a duration, so they stay in step.
function round(duration: number, steps: Step[], ease: Ease = 'easeOut'): SiteMove {
    const transforms = steps.flatMap(([, , transform]) => transform ?? []);
    return {
        animate: { opacity: steps.map(([, opacity]) => opacity), ...(transforms.length > 0 && { transform: transforms }) },
        transition: { duration, ease, times: steps.map(([percent]) => percent / 100) },
    };
}

function shift(duration: number, steps: [percent: number, transform: string][], ease: Ease = 'easeInOut', delay = 0): SiteMove {
    return {
        animate: { transform: steps.map(([, transform]) => transform) },
        transition: { duration, delay, ease, times: steps.map(([percent]) => percent / 100) },
    };
}

/* Hero */

const at = (x: number, y: number, turn: number) => `translate(${x}px, ${y}px) rotate(${turn}deg)`;

// head: how far into its round an icon starts, so they don't move together.
export const heroFloat = (duration: number, head: number): SiteMove =>
    shift(
        duration,
        [
            [0, at(0, 0, 0)],
            [25, at(3, -8, 2)],
            [50, at(0, -14, 0)],
            [75, at(-3, -7, -2)],
            [100, at(0, 0, 0)],
        ],
        'easeInOut',
        -head,
    );

/* Features */

// A light passing over a round icon.
export const iconShine = (delay: number): SiteMove =>
    shift(
        5,
        [
            [0, 'translateX(-120%)'],
            [70, 'translateX(-120%)'],
            [100, 'translateX(120%)'],
        ],
        'easeInOut',
        delay,
    );

const EDITOR_ROUND = 14;
const tap = (duration: number, percent: number): SiteMove =>
    round(duration, [
        [0, 0, 'scale(1.7)'],
        [percent - 3.2, 0, 'scale(1.7)'],
        [percent - 0.9, 0.95, 'scale(1)'],
        [percent, 1, 'scale(0.78)'],
        [percent + 1.3, 0.9, 'scale(1.05)'],
        [percent + 3.6, 0, 'scale(1.5)'],
        [100, 0, 'scale(1.5)'],
    ]);

// A lettering style is picked, then another design, and the design goes back.
export const EDITOR = {
    tapStyle: tap(EDITOR_ROUND, 21.4),
    tapDesign: tap(EDITOR_ROUND, 47),
    tapBack: tap(EDITOR_ROUND, 88),
    pickedStyle: round(EDITOR_ROUND, [
        [0, 0],
        [21.4, 0],
        [22.5, 1],
        [96.4, 1],
        [100, 0],
    ]),
    otherDesign: round(EDITOR_ROUND, [
        [0, 0],
        [47, 0],
        [50.5, 1],
        [88, 1],
        [91.5, 0],
        [100, 0],
    ]),
} satisfies Record<string, SiteMove>;

const COUNT_ROUND = 9.6;
const seen = (from: number, to: number): SiteMove =>
    round(COUNT_ROUND, [
        [0, 0],
        [from, 0],
        [from + 1.5, 1],
        [to, 1],
        [to + 1.5, 0],
        [100, 0],
    ]);
const badge = (percent: number): SiteMove =>
    round(COUNT_ROUND, [
        [0, 0, 'translateY(60%) scale(0.6)'],
        [percent, 0, 'translateY(60%) scale(0.6)'],
        [percent + 2.1, 1, 'translateY(0%) scale(1.15)'],
        [percent + 4.2, 1, 'translateY(0%) scale(1)'],
        [percent + 11.4, 1, 'translateY(0%) scale(1)'],
        [percent + 15.1, 0, 'translateY(-40%) scale(1)'],
        [100, 0, 'translateY(-40%) scale(1)'],
    ]);

// The numbers of the guest list climb as three replies come in. The screen shows where they end.
export const RSVP_COUNT = {
    first: seen(0.5, 16.5),
    second: seen(15.6, 37.4),
    third: seen(36.5, 58.2),
    ring: round(COUNT_ROUND, [
        [0, 0],
        [15.6, 0],
        [17.2, 0.8],
        [25, 0],
        [57.3, 0],
        [58.9, 0.8],
        [66.7, 0],
        [100, 0],
    ]),
    plusTwo: badge(15.6),
    plusThree: badge(57.3),
} satisfies Record<string, SiteMove>;

// A reply under the text jumps when its turn comes.
const reply = (percent: number): SiteMove =>
    shift(
        COUNT_ROUND,
        [
            [0, 'scale(1)'],
            [percent - 3.1, 'scale(1)'],
            [percent, 'scale(1.1)'],
            [percent + 6.3, 'scale(1)'],
            [100, 'scale(1)'],
        ],
        'easeOut',
    );
export const REPLY_CHIPS = { first: reply(15.6), second: reply(36.5), third: reply(57.3) } satisfies Record<string, SiteMove>;

/* RSVP on three phones */

const REPLY_ROUND = 12.6;
const cover = (until: number): SiteMove =>
    round(REPLY_ROUND, [
        [0, 0],
        [1.5, 1],
        [until, 1],
        [until + 1, 0],
        [100, 0],
    ]);

// x and y in hundredths of the picture's width; a tap presses, moves on, and presses again.
const finger = (x: number, y: number, size: number) => `translate(${x}cqw, ${y}cqw) scale(${size})`;
const flight = (start: number, from: [number, number], to: [number, number]): SiteMove => {
    const top = Math.min(from[1], to[1]) - 6;
    return round(
        REPLY_ROUND,
        [
            [0, 0, finger(...from, 0.5)],
            [start, 0, finger(...from, 0.5)],
            [start + 1.4, 1, finger(from[0] + (to[0] - from[0]) * 0.2, from[1] + (top - from[1]) * 0.6, 1.1)],
            [start + 3.4, 1, finger((from[0] + to[0]) / 2, top, 1.25)],
            [start + 5.4, 1, finger(from[0] + (to[0] - from[0]) * 0.8, to[1] + (top - to[1]) * 0.6, 1.1)],
            [start + 6.8, 0, finger(...to, 0.55)],
            [100, 0, finger(...to, 0.55)],
        ],
        'linear',
    );
};

// A guest says yes with one more adult and a message. The reply flies to the list, and the totals go up by two.
export const REPLY = {
    noAnswer: cover(7.9),
    noAdult: cover(18.7),
    noMessage: round(
        REPLY_ROUND,
        [
            [0, 0, 'scaleX(1)'],
            [1.5, 1, 'scaleX(1)'],
            [28.6, 1, 'scaleX(1)'],
            [38, 1, 'scaleX(0)'],
            [100, 0, 'scaleX(0)'],
        ],
        'linear',
    ),
    finger: round(
        REPLY_ROUND,
        [
            [0, 0, finger(13.2, 24, 1.7)],
            [2.8, 0, finger(13.2, 24, 1.7)],
            [6.8, 1, finger(10.2, 15.7, 1)],
            [7.9, 1, finger(10.2, 15.7, 0.76)],
            [9, 1, finger(10.2, 15.7, 1)],
            [11, 1, finger(10.2, 15.7, 1)],
            [17.6, 1, finger(28, 23.5, 1)],
            [18.7, 1, finger(28, 23.5, 0.76)],
            [19.8, 1, finger(28, 23.5, 1)],
            [23, 0, finger(28, 23.5, 1.4)],
            [100, 0, finger(28, 23.5, 1.4)],
        ],
        'easeInOut',
    ),
    toList: flight(41.7, [18, 53], [46.5, 26.7]),
    listFlash: round(REPLY_ROUND, [
        [0, 0],
        [48, 0],
        [51, 0.2],
        [63, 0],
        [100, 0],
    ]),
    toNumbers: flight(54.7, [56.5, 26.7], [73.3, 37.6]),
    oldNumbers: cover(61.5),
    numbersFlash: round(REPLY_ROUND, [
        [0, 0],
        [61.1, 0],
        [62.3, 0.18],
        [71.4, 0],
        [100, 0],
    ]),
    plusTwo: round(REPLY_ROUND, [
        [0, 0, 'translateY(60%) scale(0.5)'],
        [61.1, 0, 'translateY(60%) scale(0.5)'],
        [63.1, 1, 'translateY(0%) scale(1.18)'],
        [64.7, 1, 'translateY(0%) scale(1)'],
        [81, 1, 'translateY(0%) scale(1)'],
        [84.1, 0, 'translateY(-60%) scale(1)'],
        [100, 0, 'translateY(-60%) scale(1)'],
    ]),
} satisfies Record<string, SiteMove>;

/* RSVP, side by side */

export const cardFloat = (head: number): SiteMove =>
    shift(
        6,
        [
            [0, 'translateY(0px)'],
            [50, 'translateY(-6px)'],
            [100, 'translateY(0px)'],
        ],
        'easeInOut',
        -head,
    );

// Each icon of "all in one list" does its own thing.
export const LIST_ICONS = {
    list: shift(4, [
        [0, 'scaleX(1)'],
        [60, 'scaleX(1)'],
        [70, 'scaleX(0.2)'],
        [90, 'scaleX(1)'],
        [100, 'scaleX(1)'],
    ]),
    coming: shift(3.6, [
        [0, 'scale(1)'],
        [74, 'scale(1)'],
        [84, 'scale(1.16)'],
        [100, 'scale(1)'],
    ]),
    family: shift(2.8, [
        [0, 'translateY(0px)'],
        [60, 'translateY(0px)'],
        [72, 'translateY(-3.5px)'],
        [84, 'translateY(0.6px)'],
        [100, 'translateY(0px)'],
    ]),
    live: shift(2.6, [
        [0, 'translateY(0px) rotate(0deg) scale(1)'],
        [50, 'translateY(0px) rotate(0deg) scale(1)'],
        [62, 'translateY(-3px) rotate(-6deg) scale(1)'],
        [74, 'translateY(2px) rotate(0deg) scale(0.9)'],
        [86, 'translateY(0px) rotate(0deg) scale(1)'],
        [100, 'translateY(0px) rotate(0deg) scale(1)'],
    ]),
    reports: shift(3.8, [
        [0, 'translateY(0px)'],
        [55, 'translateY(0px)'],
        [65, 'translateY(-3px)'],
        [88, 'translateY(1.5px)'],
        [100, 'translateY(0px)'],
    ]),
} satisfies Record<string, SiteMove>;

/* Price */

export const PRICE_SHINE: SiteMove = shift(3.2, [
    [0, 'translateX(-150%) skewX(-20deg)'],
    [60, 'translateX(-150%) skewX(-20deg)'],
    [100, 'translateX(325%) skewX(-20deg)'],
]);

/* Extras: one small movement on each card, one card after the other */

const EXTRA_ROUND = 9;
const later = (move: SiteMove, delay: number): SiteMove => ({ ...move, transition: { ...move.transition, delay } });
const heart = (start: number, x: number, size: number): SiteMove =>
    round(EXTRA_ROUND, [
        [0, 0, `translate(0cqw, 0cqw) scale(0.3)`],
        [start, 0, `translate(0cqw, 0cqw) scale(0.3)`],
        [start + 2.2, 1, `translate(${x}cqw, -5cqw) scale(${size * 1.15})`],
        [start + 10, 1, `translate(${-x}cqw, -19cqw) scale(${size})`],
        [start + 15.6, 0, `translate(${x}cqw, -29cqw) scale(${size * 0.8})`],
        [100, 0, `translate(${x}cqw, -29cqw) scale(${size * 0.8})`],
    ]);
const wave = (delay: number): SiteMove =>
    later(
        round(EXTRA_ROUND, [
            [0, 0, 'translateX(-14px) scale(0.8)'],
            [2.8, 1, 'translateX(-6px) scale(0.9)'],
            [8.9, 0, 'translateX(10px) scale(1.15)'],
            [9, 0, 'translateX(-14px) scale(0.8)'],
            [11.7, 1, 'translateX(-6px) scale(0.9)'],
            [17.8, 0, 'translateX(10px) scale(1.15)'],
            [100, 0, 'translateX(10px) scale(1.15)'],
        ]),
        delay,
    );

export const EXTRA_HEARTS = { first: heart(1.1, 1.4, 1), second: heart(4.7, -1.8, 1.3), third: heart(8.9, 0.4, 0.85) } satisfies Record<
    string,
    SiteMove
>;
export const EXTRA_SCAN = {
    frame: later(
        round(EXTRA_ROUND, [
            [0, 0, 'scale(1.25)'],
            [2.8, 1, 'scale(1)'],
            [7.2, 0.55, 'scale(1.04)'],
            [11.7, 1, 'scale(1)'],
            [17.2, 1, 'scale(1.03)'],
            [22.2, 0, 'scale(1.12)'],
            [100, 0, 'scale(1.12)'],
        ]),
        2.2,
    ),
    line: later(
        round(
            EXTRA_ROUND,
            [
                [0, 0, 'translateY(-5cqw)'],
                [2.2, 0, 'translateY(-5cqw)'],
                [3.9, 1, 'translateY(-3cqw)'],
                [15, 1, 'translateY(9cqw)'],
                [17.2, 0, 'translateY(9cqw)'],
                [100, 0, 'translateY(9cqw)'],
            ],
            'easeInOut',
        ),
        2.2,
    ),
} satisfies Record<string, SiteMove>;
export const EXTRA_VOICE = {
    near: wave(4.4),
    far: wave(4.68),
    bubble: later(
        round(EXTRA_ROUND, [
            [0, 0, 'translateY(20px) scale(0.4)'],
            [2.8, 1, 'translateY(0px) scale(1.1)'],
            [4.7, 1, 'translateY(0px) scale(1)'],
            [24.4, 1, 'translateY(0px) scale(1)'],
            [27.8, 0, 'translateY(-10px) scale(0.94)'],
            [100, 0, 'translateY(-10px) scale(0.94)'],
        ]),
        4.4,
    ),
    download: later(
        shift(EXTRA_ROUND, [
            [0, 'translateY(0cqw)'],
            [27, 'translateY(0cqw)'],
            [31, 'translateY(1.6cqw)'],
            [35, 'translateY(0cqw)'],
            [39, 'translateY(1.6cqw)'],
            [43, 'translateY(0cqw)'],
            [100, 'translateY(0cqw)'],
        ]),
        4.4,
    ),
} satisfies Record<string, SiteMove>;
export const voiceBar = (head: number): SiteMove =>
    shift(
        0.62,
        [
            [0, 'scaleY(0.45)'],
            [50, 'scaleY(1.15)'],
            [100, 'scaleY(0.45)'],
        ],
        'easeInOut',
        -head,
    );
