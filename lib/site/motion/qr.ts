import { loopOf, type LoopStep } from '@/lib/site/motion/frames';
import type { SiteMove } from '@/lib/site/motion/types';

// The movements of the QR photos page. Percentages are of a scene's cycle; `var(--…)` are places the pieces set in
// their own classes, because a phone lays the scenes out differently.

// ---- Hero: the code is scanned, four photos leave their prints and land in the album.

const HERO_SECONDS = 13.5;
const FLY: [number, number, number, number] = [0.45, 0.05, 0.4, 1];

export const HERO_CODE_LIFT = loopOf({
    seconds: HERO_SECONDS,
    ease: 'easeInOut',
    steps: [
        [0, null, 'translateY(0%)'],
        [3.3, null, 'translateY(-20.17%)'],
        [[4.8, 11.5], null, 'translateY(-18.01%)'],
        [15, null, 'translateY(1.26%)'],
        [[16.8, 100], null, 'translateY(0%)'],
    ],
});

export const HERO_CODE_FRAME = loopOf({
    seconds: HERO_SECONDS,
    ease: 'easeInOut',
    steps: [
        [[0, 0.7], 0, 'scale(1.28)'],
        [3.3, 1, 'scale(1)'],
        [4.8, 0.55, 'scale(1.05)'],
        [6.5, 1, 'scale(1)'],
        [8.2, 0.55, 'scale(1.05)'],
        [10, 1, 'scale(0.95)'],
        [11.5, 1, 'scale(1.06)'],
        [[14, 100], 0, 'scale(1.18)'],
    ],
});

export const HERO_CODE_SCAN = loopOf({
    seconds: HERO_SECONDS,
    ease: 'easeInOut',
    steps: [
        [[0, 2.22], 0, 'translateY(-100%)'],
        [3.33, 1],
        [10, 1, 'translateY(233%)'],
        [[11.85, 100], 0, 'translateY(233%)'],
    ],
});

export const HERO_TAP = loopOf({
    seconds: HERO_SECONDS,
    ease: 'easeOut',
    steps: [
        [[0, 12.96], 0, 'scale(1.7)'],
        [15.19, 1, 'scale(1)'],
        [16.3, 1, 'scale(0.78)'],
        [17.78, 0.8, 'scale(1.1)'],
        [[20.37, 100], 0, 'scale(1.6)'],
    ],
});

// The album starts two rows down (`row` is one row, in percent of the album) and comes back up as photos arrive.
export function heroAlbumMove(row: number): SiteMove {
    return loopOf({
        seconds: HERO_SECONDS,
        ease: [0.3, 0, 0.2, 1],
        rest: { opacity: 1 },
        steps: [
            [0, 0, `translateY(${-2 * row}%)`],
            [2.96, 1],
            [20, null, `translateY(${-2 * row}%)`],
            [[23.7, 43.7], null, `translateY(${-row}%)`],
            [47.41, null, 'translateY(0%)'],
            [95.56, 1],
            [[99.26, 100], 0, 'translateY(0%)'],
        ],
    });
}

// Each photo: its way from the print to the album (in its own size), when it leaves, and when it is there.
const HERO_FLIGHTS = [
    { leaves: 23.7, from: ['220%,-256%', 10.6, 1.05, 1.16], half: ['124%,-172%', -5.3, 1.15] },
    { leaves: 31.11, from: ['188%,-302%', -9, 0.55, 0.61], half: ['108%,-195%', 4.5, 0.9] },
    { leaves: 47.41, from: ['276%,45%', 15, 0.86, 0.95], half: ['152%,-22%', -7.5, 1.05] },
    { leaves: 54.81, from: ['213%,248%', -9.8, 1, 1.1], half: ['120%,80%', 4.9, 1.12] },
] as const;

export const HERO_FLIGHT_MOVES = HERO_FLIGHTS.map(({ leaves, from: [start, turn, small, big], half: [middle, halfTurn, halfSize] }) =>
    loopOf({
        seconds: HERO_SECONDS,
        ease: FLY,
        steps: [
            [[0, leaves], 0, `translate(${start}) rotate(${turn}deg) scale(${small})`],
            [leaves + 1.11, 1, `translate(${start}) rotate(${turn}deg) scale(${big})`],
            [leaves + 4.45, 1, `translate(${middle}) rotate(${halfTurn}deg) scale(${halfSize})`],
            [leaves + 7.78, 1, 'translate(0%,0%) rotate(0deg) scale(1)'],
            [[leaves + 8.15, 100], 0, 'translate(0%,0%) rotate(0deg) scale(1)'],
        ],
    }),
);

export const HERO_LANDED_MOVES = HERO_FLIGHTS.map(({ leaves }) =>
    loopOf({
        seconds: HERO_SECONDS,
        ease: 'easeOut',
        steps: [
            [[0, leaves + 7.41], 0, 'scale(1)'],
            [leaves + 7.63, 1, 'scale(1.07)'],
            [[leaves + 9.26, 100], 1, 'scale(1)'],
        ],
    }),
);

// The print whose photo has just left.
const nudge = (at: number) =>
    loopOf({
        seconds: HERO_SECONDS,
        ease: 'easeInOut',
        steps: [
            [[0, at], null, 'scale(1)'],
            [at + 1.48, null, 'scale(1.04)'],
            [[at + 4.45, 100], null, 'scale(1)'],
        ],
    });
export const HERO_TOP_POST = nudge(22.22);
export const HERO_BOTTOM_POST = nudge(53.33);

export const HERO_FATHER = loopOf({
    seconds: HERO_SECONDS,
    ease: 'easeInOut',
    steps: [
        [[0, 47.04], 1, 'scale(1) rotate(0deg)'],
        [[48.52, 68.15], 0, 'scale(0.9) rotate(0deg)'],
        [70.37, 1, 'scale(1.08) rotate(2deg)'],
        [[72.59, 100], 1, 'scale(1) rotate(0deg)'],
    ],
});

export const HERO_FIRE = loopOf({
    seconds: 1.9,
    ease: 'easeInOut',
    steps: [
        [0, null, 'scale(1,1) rotate(0deg) translateY(0%)'],
        [25, null, 'scale(1.05,0.97) rotate(-3deg) translateY(0%)'],
        [50, null, 'scale(0.97,1.09) rotate(0deg) translateY(-2%)'],
        [75, null, 'scale(1.03,0.99) rotate(3deg) translateY(0%)'],
        [100, null, 'scale(1,1) rotate(0deg) translateY(0%)'],
    ],
});

const heartbeat = (delay: number) =>
    loopOf({
        seconds: 2.4,
        delay,
        ease: 'easeInOut',
        steps: [
            [0, null, 'scale(1)'],
            [12, null, 'scale(1.17)'],
            [24, null, 'scale(1)'],
            [35, null, 'scale(1.1)'],
            [[46, 100], null, 'scale(1)'],
        ],
    });
export const HERO_HEART = heartbeat(0);
export const HERO_HEART_SMALL = heartbeat(1.2);

const drift = (seconds: number, delay: number) =>
    loopOf({
        seconds,
        delay,
        ease: 'easeInOut',
        steps: [
            [0, null, 'translateY(0%) rotate(0deg)'],
            [50, null, 'translateY(-1.8%) rotate(-1.2deg)'],
            [100, null, 'translateY(0%) rotate(0deg)'],
        ],
    });
export const HERO_PRINT_LEFT = drift(8, 0);
export const HERO_PRINT_RIGHT = drift(7, -2);
export const HERO_PRINT_TOP = drift(6, -4);

// ---- Events: a finder frame goes from one to the next. Four stops of two seconds.

const EVENT_SECONDS = 8;
const EVENT_SHARE = 25;

export const eventRingMove = (index: number) => {
    const at = (share: number) => (index + share) * EVENT_SHARE;
    return loopOf({
        seconds: EVENT_SECONDS,
        ease: 'easeInOut',
        steps: [
            [[0, at(0.15)], null, 'scale(1)'],
            [at(0.3), null, 'scale(1.06)'],
            [[at(0.45), at(0.8)], null, 'scale(1.03)'],
            [[at(1), 100], null, 'scale(1)'],
        ],
    });
};

const eventPlace = (index: number) => `translate(var(--x${index}),var(--y${index}))`;
const eventsHalfway = (index: number) =>
    `translate(calc((var(--x${index}) + var(--x${index + 1}))/2),calc((var(--y${index}) + var(--y${index + 1}))/2 - 20px))`;

export const EVENT_FRAME = loopOf({
    seconds: EVENT_SECONDS,
    ease: 'easeInOut',
    steps: [
        [0, 0, `${eventPlace(0)} scale(1.22) rotate(0deg)`],
        ...[0, 1, 2, 3].flatMap((index): LoopStep[] => {
            const at = (share: number) => (index + share) * EVENT_SHARE;
            return [
                [at(0.2), 1, `${eventPlace(index)} scale(1.08) rotate(0deg)`],
                [at(0.3), 1, `${eventPlace(index)} scale(1.01) rotate(0deg)`],
                [[at(0.425), at(0.75)], 1, `${eventPlace(index)} scale(1.05) rotate(0deg)`],
                ...(index < 3 ? [[at(0.975), 1, `${eventsHalfway(index)} scale(0.86) rotate(6deg)`] as const] : []),
            ];
        }),
        [100, 0, `${eventPlace(3)} scale(1.16) rotate(0deg)`],
    ],
});

// ---- Collection, on the day: four guests take a photo each, it goes through the code into the album.

const PARTY_SECONDS = 10;
const PARTY_GAP = 14;
const TILT = 'rotate(var(--r))';
const GUESTS = [0, 1, 2, 3];

export const GUEST_PHONE_MOVES = GUESTS.map((guest) => {
    const start = guest * PARTY_GAP;
    return loopOf({
        seconds: PARTY_SECONDS,
        ease: 'easeInOut',
        steps: [
            [[0, start + 3], null, `translateY(0cqw) ${TILT} scale(1)`],
            [start + 6.5, null, 'translateY(-0.8cqw) rotate(calc(var(--r)*0.6)) scale(1.04)'],
            [[start + 13, 100], null, `translateY(0cqw) ${TILT} scale(1)`],
        ],
    });
});

export const GUEST_FLASH_MOVES = GUESTS.map((guest) => {
    const start = guest * PARTY_GAP;
    return loopOf({
        seconds: PARTY_SECONDS,
        ease: 'easeOut',
        steps: [
            [[0, start + 4.8], 0],
            [start + 6, 0.9],
            [[start + 9.5, 100], 0],
        ],
    });
});

const AT_PHONE = 'translate(var(--ax),var(--ay)) rotate(var(--ar))';
const AT_CODE = 'translate(var(--qx),var(--qy)) rotate(0deg)';
const AT_ALBUM = 'translate(var(--bx),var(--by)) rotate(0deg)';

export const GUEST_PHOTO_MOVES = GUESTS.map((guest) => {
    const start = guest * PARTY_GAP;
    return loopOf({
        seconds: PARTY_SECONDS,
        ease: [0.45, 0, 0.3, 1],
        steps: [
            [[0, start + 6], 0, `${AT_PHONE} scale(0.9)`],
            [start + 7.8, 1, `${AT_PHONE} scale(1.12)`],
            [start + 10.2, 1, `${AT_PHONE} scale(1.05)`],
            [start + 15.5, 1, `${AT_CODE} scale(0.6)`],
            [start + 17.2, 1, `${AT_CODE} scale(0.42)`],
            [start + 23.5, 1, `${AT_ALBUM} scale(1.06)`],
            [start + 25.5, 1, `${AT_ALBUM} scale(1)`],
            [[start + 26.5, 100], 0, `${AT_ALBUM} scale(1)`],
        ],
    });
});

export const GUEST_ARRIVAL_MOVES = GUESTS.map((guest) => {
    const start = guest * PARTY_GAP;
    return loopOf({
        seconds: PARTY_SECONDS,
        ease: 'easeOut',
        rest: { opacity: 1 },
        steps: [
            [[0, start + 25], 0],
            [[start + 26, 94], 1],
            [[99, 100], 0],
        ],
    });
});

const eachScan = (rest: string | number, peak: string | number) =>
    GUESTS.flatMap((guest) => [
        [guest * PARTY_GAP + 13.5, rest] as const,
        [guest * PARTY_GAP + 16.5, peak] as const,
        [guest * PARTY_GAP + 21, rest] as const,
    ]);
export const CODE_PULSE = loopOf({
    seconds: PARTY_SECONDS,
    ease: 'easeOut',
    steps: eachScan('scale(1)', 'scale(1.06)').map(([at, transform]) => [at, null, transform as string]),
});
export const CODE_RING = loopOf({
    seconds: PARTY_SECONDS,
    ease: 'easeOut',
    steps: eachScan(0, 1).map(([at, opacity]) => [at, opacity as number]),
});

const toast = (seconds: number, [hidden, shown, held, gone]: readonly [number, number, number, number]) =>
    loopOf({
        seconds,
        ease: [0.3, 1.2, 0.5, 1],
        steps: [
            [[0, hidden], 0, 'translateY(14px) scale(0.94)'],
            [[shown, held], 1, 'translateY(0px) scale(1)'],
            [[gone, 100], 0, 'translateY(0px) scale(1)'],
        ],
    });
export const PARTY_TOASTS = [toast(PARTY_SECONDS, [51, 54, 63, 66]), toast(PARTY_SECONDS, [66, 69, 94, 97])];

// The dashes between the pieces.
export const DASHES: SiteMove = {
    animate: { transform: ['translateX(-1.5cqw)', 'translateX(0cqw)'] },
    transition: { duration: 1, ease: 'linear', repeat: Infinity },
};

// ---- Collection, the day after: the link goes out, a guest opens it and three more photos arrive.

const LINK_SECONDS = 13;

export const LINK_SENT_MOVES = [0, 1, 2].map((app) =>
    loopOf({
        seconds: LINK_SECONDS,
        ease: [0.3, 1.4, 0.5, 1],
        rest: { opacity: 1 },
        steps: [
            [[0, 6.92 + app * 3.85], 0, 'scale(0.4)'],
            [[9.23 + app * 3.85, 96.15], 1, 'scale(1)'],
            [[99.23, 100], 0, 'scale(1)'],
        ],
    }),
);

const AT_LINK = 'translate(var(--mx),var(--my)) translate(-50%,-50%)';
const AT_CHAT = 'translate(var(--nx),var(--ny)) translate(-50%,-50%)';
export const LINK_BUBBLE = loopOf({
    seconds: LINK_SECONDS,
    ease: 'easeInOut',
    steps: [
        [[0, 16.92], 0, `${AT_LINK} rotate(0deg) scale(0.5)`],
        [18.46, 1, `${AT_LINK} rotate(0deg) scale(1)`],
        [23.08, 1, `${AT_CHAT} rotate(-5deg) scale(1)`],
        [[24.23, 100], 0, `${AT_CHAT} rotate(0deg) scale(1.2)`],
    ],
});

export const CHAT_MESSAGE = loopOf({
    seconds: LINK_SECONDS,
    ease: [0.3, 1.3, 0.5, 1],
    steps: [
        [[0, 23.08], 0, 'translateY(14px) scale(0.85)'],
        [[25.77, 100], 1, 'translateY(0px) scale(1)'],
    ],
});

export const CHAT_LINK_PRESS = loopOf({
    seconds: LINK_SECONDS,
    ease: 'easeInOut',
    steps: [
        [[0, 36.15], null, 'scale(1)'],
        [37.54, null, 'scale(0.95)'],
        [[39.23, 100], null, 'scale(1)'],
    ],
});

const tap = ([hidden, shown, pressed, gone]: readonly [number, number, number, number]) =>
    loopOf({
        seconds: LINK_SECONDS,
        ease: 'easeInOut',
        steps: [
            [[0, hidden], 0, 'translate(-50%,-50%) scale(1.8)'],
            [shown, 1, 'translate(-50%,-50%) scale(1)'],
            [pressed, 1, 'translate(-50%,-50%) scale(0.75)'],
            [[gone, 100], 0, 'translate(-50%,-50%) scale(1.9)'],
        ],
    });
export const CHAT_TAP = tap([33.08, 35.77, 37.54, 39.62]);
export const PAGE_TAP = tap([44.62, 46.92, 48.85, 50.77]);

export const PAGE_OPENS = loopOf({
    seconds: LINK_SECONDS,
    ease: [0.25, 0.9, 0.3, 1],
    rest: { opacity: 1 },
    steps: [
        [[0, 38.46], 1, 'translateY(102%)'],
        [96.15, 1],
        [[41.92, 100], null, 'translateY(0%)'],
        [[99.23, 100], 0],
    ],
});

export const LATE_PHOTO_MOVES = [0, 1, 2].map((photo) => {
    const start = photo * 5;
    return loopOf({
        seconds: LINK_SECONDS,
        ease: [0.45, 0, 0.3, 1],
        steps: [
            [[0, start + 50.77], 0, 'translate(var(--ax),var(--ay)) rotate(0deg) scale(0.5)'],
            [start + 53.08, 1, `${AT_PHONE} scale(1.08)`],
            [start + 54.62, 1, `${AT_PHONE} scale(1.04)`],
            [start + 60.77, 1, `${AT_ALBUM} scale(1.06)`],
            [start + 62.31, 1, `${AT_ALBUM} scale(1)`],
            [[start + 63.08, 100], 0, `${AT_ALBUM} scale(1)`],
        ],
    });
});

export const LATE_ARRIVAL_MOVES = [0, 1, 2].map((photo) =>
    loopOf({
        seconds: LINK_SECONDS,
        ease: 'easeOut',
        rest: { opacity: 1 },
        steps: [
            [[0, photo * 5 + 61.92], 0],
            [[photo * 5 + 62.69, 95.38], 1],
            [[99.23, 100], 0],
        ],
    }),
);

export const LATE_TOAST = toast(LINK_SECONDS, [68.46, 70.77, 95.38, 98.46]);

// The arrow between the two ways: drawn once, then it nods.
export const ARROW_LINE: SiteMove = {
    initial: { transform: 'scaleY(0)' },
    animate: { transform: 'scaleY(1)' },
    transition: { duration: 0.9, delay: 0.3, ease: [0.5, 0, 0.4, 1] },
};
export const ARROW_HEAD: SiteMove = {
    initial: { opacity: 0, transform: 'scale(0)' },
    animate: { opacity: 1, transform: 'scale(1)' },
    transition: { duration: 0.45, delay: 1.1, ease: [0.3, 1.7, 0.5, 1] },
};
export const ARROW_NOD = loopOf({
    seconds: 1.5,
    delay: 1.7,
    ease: 'easeInOut',
    steps: [
        [0, null, 'translateY(0px)'],
        [45, null, 'translateY(13px)'],
        [100, null, 'translateY(0px)'],
    ],
});

// ---- The small icons.

export const ICON_MOVES = {
    lock: loopOf({
        seconds: 4,
        ease: 'easeInOut',
        rest: { transform: 'translateY(0px)' },
        steps: [
            [[0, 12], null, 'translateY(-4px)'],
            [[24, 88], null, 'translateY(0px)'],
            [100, null, 'translateY(-4px)'],
        ],
    }),
    star: loopOf({
        seconds: 3,
        ease: 'easeInOut',
        rest: { opacity: 1, transform: 'scale(1) rotate(0deg)' },
        steps: [
            [0, 0.6, 'scale(0.7) rotate(0deg)'],
            [50, 1, 'scale(1.15) rotate(20deg)'],
            [100, 0.6, 'scale(0.7) rotate(0deg)'],
        ],
    }),
    down: loopOf({
        seconds: 2.4,
        ease: 'easeInOut',
        rest: { transform: 'translateY(0px)' },
        steps: [
            [0, null, 'translateY(-3px)'],
            [50, null, 'translateY(2px)'],
            [100, null, 'translateY(-3px)'],
        ],
    }),
    paper: loopOf({
        seconds: 3.6,
        ease: 'easeInOut',
        rest: { transform: 'translateY(0px)' },
        steps: [
            [0, null, 'translateY(-5px)'],
            [[35, 80], null, 'translateY(0px)'],
            [100, null, 'translateY(-5px)'],
        ],
    }),
    card: loopOf({
        seconds: 3.4,
        ease: 'easeInOut',
        steps: [
            [0, null, 'translateX(0px) rotate(0deg)'],
            [50, null, 'translateX(2px) rotate(9deg)'],
            [100, null, 'translateX(0px) rotate(0deg)'],
        ],
    }),
    tick: loopOf({
        seconds: 3.4,
        ease: 'easeInOut',
        rest: { opacity: 1 },
        steps: [
            [[0, 10], 0],
            [[30, 90], 1],
            [100, 0],
        ],
    }),
} satisfies Record<string, SiteMove>;

// ---- Try it: the code is scanned and photos fly into the phone.

const TRY_SECONDS = 5.5;

export const TRY_CODE = loopOf({
    seconds: TRY_SECONDS,
    ease: 'easeInOut',
    steps: [
        [[0, 6], null, 'translateY(0px) rotate(0deg) scale(1)'],
        [10, null, 'translateY(-7px) rotate(-4deg) scale(1)'],
        [14, null, 'translateY(-9px) rotate(4deg) scale(1)'],
        [18, null, 'translateY(-7px) rotate(-2.5deg) scale(1)'],
        [[22, 46], null, 'translateY(-6px) rotate(0deg) scale(1)'],
        [50, null, 'translateY(-16px) rotate(0deg) scale(1.07)'],
        [54, null, 'translateY(0px) rotate(0deg) scale(0.98)'],
        [[58, 100], null, 'translateY(0px) rotate(0deg) scale(1)'],
    ],
});

export const TRY_FRAME = loopOf({
    seconds: TRY_SECONDS,
    ease: [0.3, 1.3, 0.5, 1],
    rest: { opacity: 1, transform: 'scale(1)' },
    steps: [
        [[0, 16], 0, 'scale(1.35)'],
        [[23, 44], 1, 'scale(1)'],
        [50, 1, 'scale(1.04)'],
        [84, 1, 'scale(1)'],
        [[94, 100], 0, 'scale(1.05)'],
    ],
});

export const TRY_SCAN = loopOf({
    seconds: TRY_SECONDS,
    ease: 'easeInOut',
    steps: [
        [[0, 23], 0, 'translateY(-20px)'],
        [26, 1],
        [43, 1, 'translateY(130px)'],
        [[46, 100], 0, 'translateY(130px)'],
    ],
});

export const TRY_PHONE = loopOf({
    seconds: TRY_SECONDS,
    ease: 'easeInOut',
    steps: [
        [[0, 66], null, 'translateY(0px) rotate(0deg)'],
        [72, null, 'translateY(-9px) rotate(1deg)'],
        [78, null, 'translateY(2px) rotate(0deg)'],
        [[84, 100], null, 'translateY(0px) rotate(0deg)'],
    ],
});

export const TRY_PHOTO_MOVES = [0, 1, 2, 3].map((photo) =>
    loopOf({
        seconds: TRY_SECONDS,
        delay: photo * 0.16,
        ease: [0.4, 0, 0.3, 1],
        steps: [
            [[0, 48], 0, 'translate(var(--qx),var(--qy)) rotate(0deg) scale(0.3)'],
            [[54, 58], 1, 'translate(calc(var(--qx) + var(--zx)),calc(var(--qy) + var(--zy))) rotate(var(--zr)) scale(1)'],
            [67, 1, 'translate(var(--tx),var(--ty)) rotate(0deg) scale(0.5)'],
            [[70, 100], 0, 'translate(var(--tx),var(--ty)) rotate(0deg) scale(0.2)'],
        ],
    }),
);

// ---- Table cards: a phone scans the card and the page comes up.

export const QR_CARDS_SECONDS = 6;

export const CARD_PHONE_IN: SiteMove = {
    initial: { opacity: 0, transform: 'translateY(-22cqw) rotate(14deg)' },
    animate: {
        opacity: [0, 1, 1, 1],
        transform: [
            'translateY(-22cqw) rotate(14deg)',
            'translateY(1.4cqw) rotate(-1.5deg)',
            'translateY(-0.6cqw) rotate(0.8deg)',
            'translateY(0cqw) rotate(0deg)',
        ],
    },
    transition: {
        duration: 1.1,
        delay: 0.35,
        times: [0, 0.55, 0.78, 1],
        ease: [
            [0.3, 0.8, 0.4, 1],
            [0.3, 0.8, 0.4, 1],
            [0.3, 0.8, 0.4, 1],
        ],
    },
};

export const CARD_FINDER = loopOf({
    seconds: QR_CARDS_SECONDS,
    ease: 'easeInOut',
    steps: [
        [[0, 10], 0.4, 'scale(1.16)'],
        [19, 1, 'scale(1)'],
        [30, null, 'scale(1.04)'],
        [[36, 100], 1, 'scale(1)'],
    ],
});

export const CARD_SCAN = loopOf({
    seconds: QR_CARDS_SECONDS,
    ease: 'easeInOut',
    steps: [
        [[0, 17], 0, 'translateY(calc(var(--reach)*-1))'],
        [19, 1],
        [32, 1, 'translateY(var(--reach))'],
        [[35, 100], 0, 'translateY(var(--reach))'],
    ],
});

export const CARD_ADDRESS = loopOf({
    seconds: QR_CARDS_SECONDS,
    ease: 'easeOut',
    steps: [
        [[0, 34], 0, 'translateX(-50%) scale(0.7)'],
        [[38, 45], 1, 'translateX(-50%) scale(1)'],
        [48, null, 'translateX(-50%) scale(0.88)'],
        [[51, 100], 1, 'translateX(-50%) scale(1)'],
    ],
});

// The page slides open from the bottom of the phone: the window goes up while the page inside it stays put.
const pageOpens = (closed: string) =>
    loopOf({
        seconds: QR_CARDS_SECONDS,
        ease: [0.3, 0.8, 0.3, 1],
        steps: [
            [[0, 50], null, closed],
            [[60, 100], null, 'translateY(0%)'],
        ],
    });
export const CARD_PAGE_WINDOW = pageOpens('translateY(100%)');
export const CARD_PAGE = pageOpens('translateY(-100%)');
export const CARD_PAGE_FADE = loopOf({
    seconds: QR_CARDS_SECONDS,
    ease: [0.3, 0.8, 0.3, 1],
    rest: { opacity: 1 },
    steps: [
        [[0, 97], 1],
        [100, 0],
    ],
});

// ---- The day: a line goes through five moments.

export const QR_DAY_SECONDS = 8;

const lineMove = (axis: 'X' | 'Y') =>
    loopOf({
        seconds: QR_DAY_SECONDS,
        ease: 'easeInOut',
        rest: { opacity: 1 },
        steps: [
            [0, null, `scale${axis}(0)`],
            ...[0, 1, 2, 3, 4].map((step): LoopStep => [[step * 17 + 2, step * 17 + 12], null, `scale${axis}(${(step * 2 + 1) / 10})`]),
            [[86, 97], 1, `scale${axis}(1)`],
            [100, 0, `scale${axis}(1)`],
        ],
    });
export const DAY_LINE_ACROSS = lineMove('X');
export const DAY_LINE_DOWN = lineMove('Y');

export const DAY_PHOTO_MOVES = [0, 1, 2, 3, 4].map((step) =>
    loopOf({
        seconds: QR_DAY_SECONDS,
        ease: 'easeInOut',
        steps: [
            [[0, step * 17], null, 'translateY(0px) rotate(var(--r)) scale(1)'],
            [[step * 17 + 4, step * 17 + 11], null, 'translateY(var(--up)) rotate(0deg) scale(var(--sc))'],
            [[step * 17 + 16, 100], null, 'translateY(0px) rotate(var(--r)) scale(1)'],
        ],
    }),
);

export const DAY_DOT_MOVES = [0, 1, 2, 3, 4].map((step) =>
    loopOf({
        seconds: QR_DAY_SECONDS,
        ease: 'easeInOut',
        steps: [
            [[0, step * 17 + 1], null, 'scale(1)'],
            [step * 17 + 3, null, 'scale(1.45)'],
            [[step * 17 + 6, 100], null, 'scale(1)'],
        ],
    }),
);

export const DAY_DOT_COLOR_MOVES = [0, 1, 2, 3, 4].map((step) =>
    loopOf({
        seconds: QR_DAY_SECONDS,
        ease: 'easeInOut',
        steps: [
            [[0, step * 17 + 1], 0],
            [[step * 17 + 3, 96], 1],
            [100, 0],
        ],
    }),
);

// ---- Comparison: the ticks of our column pop in, row after row.

export const COMPARE_TICK_MOVES = [0, 1, 2, 3, 4, 5, 6, 7].map((row) =>
    loopOf({
        seconds: 9,
        delay: row * 0.25,
        ease: [0.3, 1.5, 0.5, 1],
        rest: { transform: 'scale(1)' },
        steps: [
            [0, null, 'scale(0)'],
            [5, null, 'scale(1.18)'],
            [[8, 94], null, 'scale(1)'],
            [[99, 100], null, 'scale(0)'],
        ],
    }),
);

// A new card design wipes in from the left: the window comes in while the card inside it stays put.
const WIPE = { duration: 0.75, ease: [0.6, 0, 0.3, 1] } as const;
export const CARD_WIPE: SiteMove = { animate: { transform: ['translateX(-100%)', 'translateX(0%)'] }, transition: WIPE };
export const CARD_WIPE_INNER: SiteMove = { animate: { transform: ['translateX(100%)', 'translateX(0%)'] }, transition: WIPE };
