import type { ScenePiece } from '@/lib/site/home/scene';
import { loopSteps } from '@/lib/site/home/steps';
import type { SiteMove } from '@/lib/site/motion/types';

// One round: two guests write a wish, each goes into the phone and the book, then the four ways to keep them play.
// It rests with both wishes in the book.
const ROUND_SECONDS = 21.5;
const REST = 92;

export const WISH_ICONS: readonly ScenePiece[] = [
    {
        art: 'wish-pdf',
        at: [16.133, 8.648, 48.28],
        origin: '43% 26%',
        loop: loopSteps(
            ROUND_SECONDS,
            [
                [0, { transform: 'translate(0%, 0%) scale(1)' }],
                [35.81, { transform: 'translate(0%, 0%) scale(1)' }],
                [36.65, { transform: 'translate(0%, 1%) scale(1.03, 0.97)' }],
                [37.67, { transform: 'translate(0%, -4%) scale(1.05)' }],
                [38.7, { transform: 'translate(0%, 0.8%) scale(1)' }],
                [39.77, { transform: 'translate(0%, 0%) scale(1)' }],
                [100, { transform: 'translate(0%, 0%) scale(1)' }],
            ],
            { rest: REST },
        ),
    },
    {
        art: 'wish-sound',
        at: [5.575, 58.418, 17.734],
        origin: '27% 30%',
        loop: loopSteps(
            ROUND_SECONDS,
            [
                [0, { transform: 'scale(1)' }],
                [27.44, { transform: 'scale(1)' }],
                [28.28, { transform: 'scale(1.12)' }],
                [29.3, { transform: 'scale(0.96)' }],
                [30.33, { transform: 'scale(1.08)' }],
                [31.4, { transform: 'scale(1)' }],
                [100, { transform: 'scale(1)' }],
            ],
            { rest: REST },
        ),
    },
    {
        art: 'wish-print',
        at: [58.244, 27.415, 19.217],
        origin: '29% 33%',
        loop: loopSteps(
            ROUND_SECONDS,
            [
                [0, { transform: 'translate(0%, 0%)' }],
                [71.16, { transform: 'translate(0%, 0%)' }],
                [71.67, { transform: 'translate(-0.9%, 0%)' }],
                [72.19, { transform: 'translate(0.9%, 0.6%)' }],
                [72.7, { transform: 'translate(-0.9%, -0.6%)' }],
                [73.21, { transform: 'translate(0.9%, 0%)' }],
                [73.72, { transform: 'translate(-0.9%, 0.6%)' }],
                [74.23, { transform: 'translate(0.9%, -0.6%)' }],
                [74.74, { transform: 'translate(-0.9%, 0%)' }],
                [75.26, { transform: 'translate(0.9%, 0.6%)' }],
                [75.77, { transform: 'translate(-0.9%, -0.6%)' }],
                [76.28, { transform: 'translate(0.9%, 0%)' }],
                [76.79, { transform: 'translate(-0.9%, 0.6%)' }],
                [77.44, { transform: 'translate(0%, 0%)' }],
                [100, { transform: 'translate(0%, 0%)' }],
            ],
            { ease: 'linear', rest: REST },
        ),
    },
    {
        art: 'wish-globe',
        at: [71.174, 68.353, 18.565],
        origin: '28% 33%',
        loop: loopSteps(
            ROUND_SECONDS,
            [
                [0, { transform: 'rotate(0deg) scale(1)' }],
                [81.86, { transform: 'rotate(0deg) scale(1)' }],
                [82.7, { transform: 'rotate(-10deg) scale(1.08)' }],
                [83.72, { transform: 'rotate(8deg) scale(1.1)' }],
                [84.74, { transform: 'rotate(-3deg) scale(1.04)' }],
                [85.81, { transform: 'rotate(0deg) scale(1)' }],
                [100, { transform: 'rotate(0deg) scale(1)' }],
            ],
            { rest: REST },
        ),
    },
];

// The list in the phone moving down by one wish, twice.
export const WISH_LIST = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'translate(0%, 0%)' }],
        [1.4, { opacity: 1, transform: 'translate(0%, 0%)' }],
        [2.79, { opacity: 1, transform: 'translate(0%, 0%)' }, [0.3, 0, 0.2, 1]],
        [5.12, { opacity: 1, transform: 'translate(0%, 63.136%)' }],
        [45.12, { opacity: 1, transform: 'translate(0%, 63.136%)' }, [0.3, 0, 0.2, 1]],
        [47.44, { opacity: 1, transform: 'translate(0%, 126.271%)' }],
        [96.74, { opacity: 1, transform: 'translate(0%, 126.271%)' }],
        [98.6, { opacity: 0, transform: 'translate(0%, 126.271%)' }],
        [100, { opacity: 0, transform: 'translate(0%, 126.271%)' }],
    ],
    { ease: 'linear', rest: REST },
);
// How many wishes the phone counts.
export const WISH_COUNTS: readonly SiteMove[] = [
    loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 1, transform: 'translate(0%, 0%)' }],
            [20, { opacity: 1, transform: 'translate(0%, 0%)' }],
            [20.93, { opacity: 0, transform: 'translate(0%, -60%)' }],
            [98.6, { opacity: 0, transform: 'translate(0%, -60%)' }],
            [100, { opacity: 1, transform: 'translate(0%, 0%)' }],
        ],
        { ease: 'easeOut', rest: REST },
    ),
    loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 0, transform: 'translate(0%, 60%) scale(1)' }],
            [20, { opacity: 0, transform: 'translate(0%, 60%) scale(1)' }],
            [20.93, { opacity: 1, transform: 'translate(0%, 0%) scale(1.4)' }],
            [22.33, { opacity: 1, transform: 'translate(0%, 0%) scale(1)' }],
            [62.33, { opacity: 1, transform: 'translate(0%, 0%) scale(1)' }],
            [63.02, { opacity: 0, transform: 'translate(0%, -60%) scale(1)' }],
            [100, { opacity: 0, transform: 'translate(0%, -60%) scale(1)' }],
        ],
        { ease: 'easeOut', rest: REST },
    ),
    loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 0, transform: 'translate(0%, 60%) scale(1)' }],
            [62.33, { opacity: 0, transform: 'translate(0%, 60%) scale(1)' }],
            [63.26, { opacity: 1, transform: 'translate(0%, 0%) scale(1.4)' }],
            [64.65, { opacity: 1, transform: 'translate(0%, 0%) scale(1)' }],
            [97.67, { opacity: 1, transform: 'translate(0%, 0%) scale(1)' }],
            [98.6, { opacity: 0, transform: 'translate(0%, 0%) scale(1)' }],
            [100, { opacity: 0, transform: 'translate(0%, 0%) scale(1)' }],
        ],
        { ease: 'easeOut', rest: REST },
    ),
];

// The pen of the guest who is writing.
export const WISH_PEN = loopSteps(1.1, [
    [0, { transform: 'translate(0%, 0%) rotate(-9deg)' }],
    [50, { transform: 'translate(6%, 0%) rotate(9deg)' }],
    [100, { transform: 'translate(0%, 0%) rotate(-9deg)' }],
]);

type WishMoves = {
    // The card it is written on, from the phone to the book.
    card: SiteMove;
    // Its place in the phone's list.
    listed: SiteMove;
    // Its light, and its lines, in the book. paper moves the window over them, ink moves them back.
    glow: SiteMove;
    paper: SiteMove;
    ink: SiteMove;
    lines: readonly TypedLine[];
};
// A line being typed: the window over the letters, the letters staying where they are, and the cursor.
type TypedLine = { window: SiteMove; letters: SiteMove; cursor: SiteMove };

function typed(from: number, to: number): TypedLine {
    const slide = (start: string, end: string) =>
        loopSteps(
            ROUND_SECONDS,
            [
                [0, { transform: start }],
                [from, { transform: start }],
                [to, { transform: end }],
                [100, { transform: end }],
            ],
            { ease: 'linear', rest: REST },
        );
    return {
        window: slide('translate(-101%, 0%)', 'translate(0%, 0%)'),
        letters: slide('translate(101%, 0%)', 'translate(0%, 0%)'),
        cursor: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'translate(0%, 0%)' }],
                [from - 0.1, { opacity: 0 }],
                [from, { opacity: 1, transform: 'translate(0%, 0%)' }],
                [to, { opacity: 1, transform: 'translate(100%, 0%)' }],
                [to + 0.1, { opacity: 0 }],
                [100, { opacity: 0, transform: 'translate(100%, 0%)' }],
            ],
            { ease: 'linear', rest: REST },
        ),
    };
}

// The wish showing in the book from top to bottom.
function reveal(from: number, to: number): Pick<WishMoves, 'paper' | 'ink'> {
    const slide = (start: string) =>
        loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 1, transform: start }],
                [from, { opacity: 1, transform: start }],
                [to, { opacity: 1, transform: 'translate(0%, 0%)' }],
                [96.74, { opacity: 1, transform: 'translate(0%, 0%)' }],
                [98.6, { opacity: 0, transform: 'translate(0%, 0%)' }],
                [100, { opacity: 0, transform: 'translate(0%, 0%)' }],
            ],
            { rest: REST },
        );
    return { paper: slide('translate(0%, -101%)'), ink: slide('translate(0%, 101%)') };
}

export const WISH_MOVES: readonly WishMoves[] = [
    {
        card: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'scale(1) translate(0%, 0%) rotate(0deg)' }],
                [4.19, { opacity: 0, transform: 'scale(1) translate(0%, 0%) rotate(0deg)' }],
                [4.88, { opacity: 1, transform: 'scale(1.1) translate(0%, 0%) rotate(0deg)' }],
                [6.28, { opacity: 1, transform: 'scale(1.98) translate(9%, -56%) rotate(0deg)' }],
                [6.98, { opacity: 1, transform: 'scale(1.88) translate(9%, -52%) rotate(0deg)' }],
                [20, { opacity: 1, transform: 'scale(1.88) translate(9%, -52%) rotate(0deg)' }],
                [22.33, { opacity: 1, transform: 'scale(1.35) translate(76%, -271%) rotate(-5deg)' }],
                [24.88, { opacity: 1, transform: 'scale(0.66) translate(123%, -362%) rotate(0deg)' }],
                [26.28, { opacity: 0, transform: 'scale(0.6) translate(123%, -362%) rotate(0deg)' }],
                [100, { opacity: 0, transform: 'scale(0.6) translate(123%, -362%) rotate(0deg)' }],
            ],
            { rest: REST },
        ),
        listed: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0 }],
                [19.91, { opacity: 0 }],
                [20, { opacity: 1 }],
                [100, { opacity: 1 }],
            ],
            { ease: 'linear', rest: REST },
        ),
        glow: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0 }],
                [24.19, { opacity: 0 }],
                [26.05, { opacity: 1 }],
                [33.95, { opacity: 0 }],
                [100, { opacity: 0 }],
            ],
            { ease: 'easeOut', rest: REST },
        ),
        ...reveal(24.65, 28.84),
        lines: [typed(6.98, 12.79), typed(12.79, 18.6)],
    },
    {
        card: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'scale(1) translate(0%, 0%) rotate(0deg)' }],
                [46.51, { opacity: 0, transform: 'scale(1) translate(0%, 0%) rotate(0deg)' }],
                [47.21, { opacity: 1, transform: 'scale(1.1) translate(0%, 0%) rotate(0deg)' }],
                [48.6, { opacity: 1, transform: 'scale(1.98) translate(9%, -56%) rotate(0deg)' }],
                [49.3, { opacity: 1, transform: 'scale(1.88) translate(9%, -52%) rotate(0deg)' }],
                [62.33, { opacity: 1, transform: 'scale(1.88) translate(9%, -52%) rotate(0deg)' }],
                [64.65, { opacity: 1, transform: 'scale(1.35) translate(76%, -202%) rotate(-5deg)' }],
                [67.21, { opacity: 1, transform: 'scale(0.66) translate(123%, -224%) rotate(0deg)' }],
                [68.6, { opacity: 0, transform: 'scale(0.6) translate(123%, -224%) rotate(0deg)' }],
                [100, { opacity: 0, transform: 'scale(0.6) translate(123%, -224%) rotate(0deg)' }],
            ],
            { rest: REST },
        ),
        listed: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0 }],
                [62.23, { opacity: 0 }],
                [62.33, { opacity: 1 }],
                [100, { opacity: 1 }],
            ],
            { ease: 'linear', rest: REST },
        ),
        glow: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0 }],
                [66.51, { opacity: 0 }],
                [68.37, { opacity: 1 }],
                [76.28, { opacity: 0 }],
                [100, { opacity: 0 }],
            ],
            { ease: 'easeOut', rest: REST },
        ),
        ...reveal(66.98, 71.16),
        lines: [typed(49.3, 55.12), typed(55.12, 60.93)],
    },
];

// Distances are shares of the scene's width.
// The small drawings over the four icons: the sound's waves, the download's tick, the printer's paper, the web page.
export const WISH_WAVE = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'translate(-1.661cqw, 0cqw)' }],
        [27.44, { opacity: 0, transform: 'translate(-1.661cqw, 0cqw)' }],
        [28.6, { opacity: 1, transform: 'translate(0cqw, 0cqw)' }],
        [31.16, { opacity: 0, transform: 'translate(1.661cqw, 0cqw)' }],
        [31.26, { opacity: 0, transform: 'translate(-1.661cqw, 0cqw)' }],
        [32.33, { opacity: 1, transform: 'translate(0cqw, 0cqw)' }],
        [34.88, { opacity: 0, transform: 'translate(1.661cqw, 0cqw)' }],
        [100, { opacity: 0, transform: 'translate(1.661cqw, 0cqw)' }],
    ],
    { ease: 'easeOut', rest: REST },
);
export const WISH_VOICE = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'translate(0cqw, 2.372cqw) scale(0.4)' }],
        [27.44, { opacity: 0, transform: 'translate(0cqw, 2.372cqw) scale(0.4)' }],
        [28.6, { opacity: 1, transform: 'translate(0cqw, 0cqw) scale(1.1)' }],
        [29.4, { opacity: 1, transform: 'translate(0cqw, 0cqw) scale(1)' }],
        [39.53, { opacity: 1, transform: 'translate(0cqw, 0cqw) scale(1)' }],
        [41.16, { opacity: 0, transform: 'translate(0cqw, -0.949cqw) scale(0.94)' }],
        [100, { opacity: 0, transform: 'translate(0cqw, -0.949cqw) scale(0.94)' }],
    ],
    { ease: 'easeOut', rest: REST },
);
// Seven bars, each a little behind the one before.
export const WISH_VOICE_BARS: readonly SiteMove[] = [0, 1, 2, 3, 4, 5, 6].map((bar) =>
    loopSteps(
        0.62,
        [
            [0, { transform: 'scale(1, 0.45)' }],
            [50, { transform: 'scale(1, 1.15)' }],
            [100, { transform: 'scale(1, 0.45)' }],
        ],
        { delay: bar * -0.17 },
    ),
);
export const WISH_SAVE_BADGE = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'scale(0.8)' }],
        [35.81, { opacity: 0, transform: 'scale(0.8)' }],
        [36.74, { opacity: 1, transform: 'scale(1.12)' }],
        [37.44, { opacity: 1, transform: 'scale(1)' }],
        [42.56, { opacity: 1, transform: 'scale(1)' }],
        [43.26, { opacity: 1, transform: 'scale(1.22)' }],
        [44.42, { opacity: 1, transform: 'scale(1)' }],
        [51.63, { opacity: 1, transform: 'scale(1)' }],
        [53.02, { opacity: 0, transform: 'scale(0.9)' }],
        [100, { opacity: 0, transform: 'scale(0.9)' }],
    ],
    { ease: 'easeOut', rest: REST },
);
export const WISH_SAVE_PAGE = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'translate(0cqw, -3.084cqw) scale(1)' }],
        [36.28, { opacity: 0, transform: 'translate(0cqw, -3.084cqw) scale(1)' }],
        [37.21, { opacity: 1, transform: 'translate(0cqw, 0cqw) scale(1)' }],
        [39.3, { opacity: 1, transform: 'translate(0cqw, 4.033cqw) scale(0.8)' }],
        [41.16, { opacity: 0, transform: 'translate(0cqw, 7.355cqw) scale(0.3)' }],
        [100, { opacity: 0, transform: 'translate(0cqw, 7.355cqw) scale(0.3)' }],
    ],
    { ease: 'easeIn', rest: REST },
);
export const WISH_SAVE_ARROW = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 1, transform: 'translate(0cqw, 0cqw)' }],
        [37.21, { opacity: 1, transform: 'translate(0cqw, 0cqw)' }],
        [38.6, { opacity: 1, transform: 'translate(0cqw, 4.033cqw)' }],
        [38.65, { transform: 'translate(0cqw, -4.033cqw)' }],
        [39.77, { transform: 'translate(0cqw, 0cqw)' }],
        [40.47, { transform: 'translate(0cqw, 0cqw)' }],
        [41.86, { opacity: 1, transform: 'translate(0cqw, 4.033cqw)' }],
        [41.91, { opacity: 0, transform: 'translate(0cqw, 4.033cqw)' }],
        [100, { opacity: 0, transform: 'translate(0cqw, 4.033cqw)' }],
    ],
    { ease: 'easeOut', rest: REST },
);
// Around the badge while it saves.
export const WISH_SAVE_RING = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0 }],
        [37.21, { opacity: 0 }],
        [42.56, { opacity: 1 }],
        [100, { opacity: 1 }],
    ],
    { rest: REST },
);
export const WISH_SAVE_TICK = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'scale(0.3)' }],
        [42.33, { opacity: 0, transform: 'scale(0.3)' }],
        [43.26, { opacity: 1, transform: 'scale(1)' }],
        [100, { opacity: 1, transform: 'scale(1)' }],
    ],
    { ease: 'easeOut', rest: REST },
);
export const WISH_PRINT_PAPER = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 1, transform: 'translate(0cqw, -8.66cqw)' }],
        [71.63, { opacity: 1, transform: 'translate(0cqw, -8.66cqw)' }],
        [73.26, { transform: 'translate(0cqw, -5.457cqw)' }],
        [73.81, { transform: 'translate(0cqw, -5.457cqw)' }],
        [75.35, { transform: 'translate(0cqw, -2.372cqw)' }],
        [75.91, { transform: 'translate(0cqw, -2.372cqw)' }],
        [77.44, { opacity: 1, transform: 'translate(0cqw, 0cqw)' }],
        [87.91, { opacity: 1, transform: 'translate(0cqw, 0cqw)' }],
        [89.77, { opacity: 0, transform: 'translate(0cqw, 1.898cqw)' }],
        [89.86, { opacity: 0, transform: 'translate(0cqw, -8.66cqw)' }],
        [100, { opacity: 0, transform: 'translate(0cqw, -8.66cqw)' }],
    ],
    { rest: REST },
);
export const WISH_PRINT_LIGHT = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0 }],
        [71.16, { opacity: 0 }],
        [71.63, { opacity: 1 }],
        [73.26, { opacity: 0.2 }],
        [74.88, { opacity: 1 }],
        [76.28, { opacity: 0.2 }],
        [77.67, { opacity: 1 }],
        [85.12, { opacity: 1 }],
        [86.98, { opacity: 0 }],
        [100, { opacity: 0 }],
    ],
    { ease: 'easeOut', rest: REST },
);
export const WISH_WEB_RING = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'scale(0.4)' }],
        [82.33, { opacity: 0, transform: 'scale(0.4)' }],
        [83.02, { opacity: 1, transform: 'scale(0.7)' }],
        [85.58, { opacity: 0, transform: 'scale(1.7)' }],
        [100, { opacity: 0, transform: 'scale(1.7)' }],
    ],
    { ease: 'easeOut', rest: REST },
);
export const WISH_WEB_PAGE = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'scale(0.08)' }],
        [83.72, { opacity: 0, transform: 'scale(0.08)' }],
        [85.35, { opacity: 1, transform: 'scale(1.07)' }],
        [86.28, { opacity: 1, transform: 'scale(1)' }],
        [95.35, { opacity: 1, transform: 'scale(1)' }],
        [96.74, { opacity: 0, transform: 'scale(0.2)' }],
        [100, { opacity: 0, transform: 'scale(0.2)' }],
    ],
    { ease: 'easeOut', rest: REST },
);
export const WISH_WEB_ROWS: readonly SiteMove[] = [
    loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 0, transform: 'translate(-1.423cqw, 0cqw)' }],
            [86.51, { opacity: 0, transform: 'translate(-1.423cqw, 0cqw)' }],
            [87.67, { opacity: 1, transform: 'translate(0cqw, 0cqw)' }],
            [100, { opacity: 1, transform: 'translate(0cqw, 0cqw)' }],
        ],
        { ease: 'easeOut', rest: REST },
    ),
    loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 0, transform: 'translate(-1.423cqw, 0cqw)' }],
            [87.67, { opacity: 0, transform: 'translate(-1.423cqw, 0cqw)' }],
            [88.84, { opacity: 1, transform: 'translate(0cqw, 0cqw)' }],
            [100, { opacity: 1, transform: 'translate(0cqw, 0cqw)' }],
        ],
        { ease: 'easeOut', rest: REST },
    ),
];
