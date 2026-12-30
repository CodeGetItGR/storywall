import { type HeldFrame, heldKeyframes } from '@/lib/site/motion/keyframes';
import type { SiteMove } from '@/lib/site/motion/types';

// The movements of the QR photos page. Percentages are of a scene's cycle; `var(--…)` are places the pieces set in
// their own classes, because a phone lays the scenes out differently.

// ---- Hero: the code is scanned, four photos leave their prints and land in the album.

const HERO_SECONDS = 13.5;
const FLY: [number, number, number, number] = [0.45, 0.05, 0.4, 1];

export const HERO_CODE_LIFT = heldKeyframes(
    [
        [0, 'translateY(0%)'],
        [3.3, 'translateY(-20.17%)'],
        [[4.8, 11.5], 'translateY(-18.01%)'],
        [15, 'translateY(1.26%)'],
        [[16.8, 100], 'translateY(0%)'],
    ],
    { duration: HERO_SECONDS, ease: 'easeInOut' },
);

export const HERO_CODE_FRAME = heldKeyframes(
    [
        [[0, 0.7], 'scale(1.28)', 0],
        [3.3, 'scale(1)', 1],
        [4.8, 'scale(1.05)', 0.55],
        [6.5, 'scale(1)', 1],
        [8.2, 'scale(1.05)', 0.55],
        [10, 'scale(0.95)', 1],
        [11.5, 'scale(1.06)', 1],
        [[14, 100], 'scale(1.18)', 0],
    ],
    { duration: HERO_SECONDS, ease: 'easeInOut' },
);

export const HERO_CODE_SCAN = heldKeyframes(
    [
        [[0, 2.22], 'translateY(-100%)', 0],
        [3.33, null, 1],
        [10, 'translateY(233%)', 1],
        [[11.85, 100], 'translateY(233%)', 0],
    ],
    { duration: HERO_SECONDS, ease: 'easeInOut' },
);

export const HERO_TAP = heldKeyframes(
    [
        [[0, 12.96], 'scale(1.7)', 0],
        [15.19, 'scale(1)', 1],
        [16.3, 'scale(0.78)', 1],
        [17.78, 'scale(1.1)', 0.8],
        [[20.37, 100], 'scale(1.6)', 0],
    ],
    { duration: HERO_SECONDS, ease: 'easeOut' },
);

// The album starts two rows down (`row` is one row, in percent of the album) and comes back up as photos arrive.
export function heroAlbumMove(row: number): SiteMove {
    return heldKeyframes(
        [
            [0, `translateY(${-2 * row}%)`, 0],
            [2.96, null, 1],
            [20, `translateY(${-2 * row}%)`],
            [[23.7, 43.7], `translateY(${-row}%)`],
            [47.41, 'translateY(0%)'],
            [95.56, null, 1],
            [[99.26, 100], 'translateY(0%)', 0],
        ],
        { duration: HERO_SECONDS, ease: [0.3, 0, 0.2, 1], rest: { opacity: 1 } },
    );
}

// Each photo: its way from the print to the album (in its own size), when it leaves, and when it is there.
const HERO_FLIGHTS = [
    { leaves: 23.7, from: ['220%,-256%', 10.6, 1.05, 1.16], half: ['124%,-172%', -5.3, 1.15] },
    { leaves: 31.11, from: ['188%,-302%', -9, 0.55, 0.61], half: ['108%,-195%', 4.5, 0.9] },
    { leaves: 47.41, from: ['276%,45%', 15, 0.86, 0.95], half: ['152%,-22%', -7.5, 1.05] },
    { leaves: 54.81, from: ['213%,248%', -9.8, 1, 1.1], half: ['120%,80%', 4.9, 1.12] },
] as const;

export const HERO_FLIGHT_MOVES = HERO_FLIGHTS.map(({ leaves, from: [start, turn, small, big], half: [middle, halfTurn, halfSize] }) =>
    heldKeyframes(
        [
            [[0, leaves], `translate(${start}) rotate(${turn}deg) scale(${small})`, 0],
            [leaves + 1.11, `translate(${start}) rotate(${turn}deg) scale(${big})`, 1],
            [leaves + 4.45, `translate(${middle}) rotate(${halfTurn}deg) scale(${halfSize})`, 1],
            [leaves + 7.78, 'translate(0%,0%) rotate(0deg) scale(1)', 1],
            [[leaves + 8.15, 100], 'translate(0%,0%) rotate(0deg) scale(1)', 0],
        ],
        { duration: HERO_SECONDS, ease: FLY },
    ),
);

export const HERO_LANDED_MOVES = HERO_FLIGHTS.map(({ leaves }) =>
    heldKeyframes(
        [
            [[0, leaves + 7.41], 'scale(1)', 0],
            [leaves + 7.63, 'scale(1.07)', 1],
            [[leaves + 9.26, 100], 'scale(1)', 1],
        ],
        { duration: HERO_SECONDS, ease: 'easeOut' },
    ),
);

// The print whose photo has just left.
const nudge = (at: number) =>
    heldKeyframes(
        [
            [[0, at], 'scale(1)'],
            [at + 1.48, 'scale(1.04)'],
            [[at + 4.45, 100], 'scale(1)'],
        ],
        { duration: HERO_SECONDS, ease: 'easeInOut' },
    );
export const HERO_TOP_POST = nudge(22.22);
export const HERO_BOTTOM_POST = nudge(53.33);

export const HERO_FATHER = heldKeyframes(
    [
        [[0, 47.04], 'scale(1) rotate(0deg)', 1],
        [[48.52, 68.15], 'scale(0.9) rotate(0deg)', 0],
        [70.37, 'scale(1.08) rotate(2deg)', 1],
        [[72.59, 100], 'scale(1) rotate(0deg)', 1],
    ],
    { duration: HERO_SECONDS, ease: 'easeInOut' },
);

export const HERO_FIRE = heldKeyframes(
    [
        [0, 'scale(1,1) rotate(0deg) translateY(0%)'],
        [25, 'scale(1.05,0.97) rotate(-3deg) translateY(0%)'],
        [50, 'scale(0.97,1.09) rotate(0deg) translateY(-2%)'],
        [75, 'scale(1.03,0.99) rotate(3deg) translateY(0%)'],
        [100, 'scale(1,1) rotate(0deg) translateY(0%)'],
    ],
    { duration: 1.9, ease: 'easeInOut' },
);

const heartbeat = (delay: number) =>
    heldKeyframes(
        [
            [0, 'scale(1)'],
            [12, 'scale(1.17)'],
            [24, 'scale(1)'],
            [35, 'scale(1.1)'],
            [[46, 100], 'scale(1)'],
        ],
        { duration: 2.4, delay, ease: 'easeInOut' },
    );
export const HERO_HEART = heartbeat(0);
export const HERO_HEART_SMALL = heartbeat(1.2);

const drift = (seconds: number, delay: number) =>
    heldKeyframes(
        [
            [0, 'translateY(0%) rotate(0deg)'],
            [50, 'translateY(-1.8%) rotate(-1.2deg)'],
            [100, 'translateY(0%) rotate(0deg)'],
        ],
        { duration: seconds, delay, ease: 'easeInOut' },
    );
export const HERO_PRINT_LEFT = drift(8, 0);
export const HERO_PRINT_RIGHT = drift(7, -2);
export const HERO_PRINT_TOP = drift(6, -4);

// ---- Events: a finder frame goes from one to the next. Four stops of two seconds.

const EVENT_SECONDS = 8;
const EVENT_SHARE = 25;

export const eventRingMove = (index: number) => {
    const at = (share: number) => (index + share) * EVENT_SHARE;
    return heldKeyframes(
        [
            [[0, at(0.15)], 'scale(1)'],
            [at(0.3), 'scale(1.06)'],
            [[at(0.45), at(0.8)], 'scale(1.03)'],
            [[at(1), 100], 'scale(1)'],
        ],
        { duration: EVENT_SECONDS, ease: 'easeInOut' },
    );
};

const eventPlace = (index: number) => `translate(var(--x${index}),var(--y${index}))`;
const eventsHalfway = (index: number) =>
    `translate(calc((var(--x${index}) + var(--x${index + 1}))/2),calc((var(--y${index}) + var(--y${index + 1}))/2 - 20px))`;

export const EVENT_FRAME = heldKeyframes(
    [
        [0, `${eventPlace(0)} scale(1.22) rotate(0deg)`, 0],
        ...[0, 1, 2, 3].flatMap((index): HeldFrame[] => {
            const at = (share: number) => (index + share) * EVENT_SHARE;
            return [
                [at(0.2), `${eventPlace(index)} scale(1.08) rotate(0deg)`, 1],
                [at(0.3), `${eventPlace(index)} scale(1.01) rotate(0deg)`, 1],
                [[at(0.425), at(0.75)], `${eventPlace(index)} scale(1.05) rotate(0deg)`, 1],
                ...(index < 3 ? [[at(0.975), `${eventsHalfway(index)} scale(0.86) rotate(6deg)`, 1] as const] : []),
            ];
        }),
        [100, `${eventPlace(3)} scale(1.16) rotate(0deg)`, 0],
    ],
    { duration: EVENT_SECONDS, ease: 'easeInOut' },
);

// ---- Collection, on the day: four guests take a photo each, it goes through the code into the album.

const PARTY_SECONDS = 10;
const PARTY_GAP = 14;
const TILT = 'rotate(var(--r))';
const GUESTS = [0, 1, 2, 3];

export const GUEST_PHONE_MOVES = GUESTS.map((guest) => {
    const start = guest * PARTY_GAP;
    return heldKeyframes(
        [
            [[0, start + 3], `translateY(0cqw) ${TILT} scale(1)`],
            [start + 6.5, 'translateY(-0.8cqw) rotate(calc(var(--r)*0.6)) scale(1.04)'],
            [[start + 13, 100], `translateY(0cqw) ${TILT} scale(1)`],
        ],
        { duration: PARTY_SECONDS, ease: 'easeInOut' },
    );
});

export const GUEST_FLASH_MOVES = GUESTS.map((guest) => {
    const start = guest * PARTY_GAP;
    return heldKeyframes(
        [
            [[0, start + 4.8], null, 0],
            [start + 6, null, 0.9],
            [[start + 9.5, 100], null, 0],
        ],
        { duration: PARTY_SECONDS, ease: 'easeOut' },
    );
});

const AT_PHONE = 'translate(var(--ax),var(--ay)) rotate(var(--ar))';
const AT_CODE = 'translate(var(--qx),var(--qy)) rotate(0deg)';
const AT_ALBUM = 'translate(var(--bx),var(--by)) rotate(0deg)';

export const GUEST_PHOTO_MOVES = GUESTS.map((guest) => {
    const start = guest * PARTY_GAP;
    return heldKeyframes(
        [
            [[0, start + 6], `${AT_PHONE} scale(0.9)`, 0],
            [start + 7.8, `${AT_PHONE} scale(1.12)`, 1],
            [start + 10.2, `${AT_PHONE} scale(1.05)`, 1],
            [start + 15.5, `${AT_CODE} scale(0.6)`, 1],
            [start + 17.2, `${AT_CODE} scale(0.42)`, 1],
            [start + 23.5, `${AT_ALBUM} scale(1.06)`, 1],
            [start + 25.5, `${AT_ALBUM} scale(1)`, 1],
            [[start + 26.5, 100], `${AT_ALBUM} scale(1)`, 0],
        ],
        { duration: PARTY_SECONDS, ease: [0.45, 0, 0.3, 1] },
    );
});

export const GUEST_ARRIVAL_MOVES = GUESTS.map((guest) => {
    const start = guest * PARTY_GAP;
    return heldKeyframes(
        [
            [[0, start + 25], null, 0],
            [[start + 26, 94], null, 1],
            [[99, 100], null, 0],
        ],
        { duration: PARTY_SECONDS, ease: 'easeOut', rest: { opacity: 1 } },
    );
});

const eachScan = (rest: string | number, peak: string | number) =>
    GUESTS.flatMap((guest) => [
        [guest * PARTY_GAP + 13.5, rest] as const,
        [guest * PARTY_GAP + 16.5, peak] as const,
        [guest * PARTY_GAP + 21, rest] as const,
    ]);
export const CODE_PULSE = heldKeyframes(
    eachScan('scale(1)', 'scale(1.06)').map(([at, transform]) => [at, transform as string]),
    { duration: PARTY_SECONDS, ease: 'easeOut' },
);
export const CODE_RING = heldKeyframes(
    eachScan(0, 1).map(([at, opacity]) => [at, null, opacity as number]),
    { duration: PARTY_SECONDS, ease: 'easeOut' },
);

const toast = (seconds: number, [hidden, shown, held, gone]: readonly [number, number, number, number]) =>
    heldKeyframes(
        [
            [[0, hidden], 'translateY(14px) scale(0.94)', 0],
            [[shown, held], 'translateY(0px) scale(1)', 1],
            [[gone, 100], 'translateY(0px) scale(1)', 0],
        ],
        { duration: seconds, ease: [0.3, 1.2, 0.5, 1] },
    );
export const PARTY_TOASTS = [toast(PARTY_SECONDS, [51, 54, 63, 66]), toast(PARTY_SECONDS, [66, 69, 94, 97])];

// The dashes between the pieces.
export const DASHES: SiteMove = {
    animate: { transform: ['translateX(-1.5cqw)', 'translateX(0cqw)'] },
    transition: { duration: 1, ease: 'linear', repeat: Infinity },
};

// ---- Collection, the day after: the link goes out, a guest opens it and three more photos arrive.

const LINK_SECONDS = 13;

export const LINK_SENT_MOVES = [0, 1, 2].map((app) =>
    heldKeyframes(
        [
            [[0, 6.92 + app * 3.85], 'scale(0.4)', 0],
            [[9.23 + app * 3.85, 96.15], 'scale(1)', 1],
            [[99.23, 100], 'scale(1)', 0],
        ],
        { duration: LINK_SECONDS, ease: [0.3, 1.4, 0.5, 1], rest: { opacity: 1 } },
    ),
);

const AT_LINK = 'translate(var(--mx),var(--my)) translate(-50%,-50%)';
const AT_CHAT = 'translate(var(--nx),var(--ny)) translate(-50%,-50%)';
export const LINK_BUBBLE = heldKeyframes(
    [
        [[0, 16.92], `${AT_LINK} rotate(0deg) scale(0.5)`, 0],
        [18.46, `${AT_LINK} rotate(0deg) scale(1)`, 1],
        [23.08, `${AT_CHAT} rotate(-5deg) scale(1)`, 1],
        [[24.23, 100], `${AT_CHAT} rotate(0deg) scale(1.2)`, 0],
    ],
    { duration: LINK_SECONDS, ease: 'easeInOut' },
);

export const CHAT_MESSAGE = heldKeyframes(
    [
        [[0, 23.08], 'translateY(14px) scale(0.85)', 0],
        [[25.77, 100], 'translateY(0px) scale(1)', 1],
    ],
    { duration: LINK_SECONDS, ease: [0.3, 1.3, 0.5, 1] },
);

export const CHAT_LINK_PRESS = heldKeyframes(
    [
        [[0, 36.15], 'scale(1)'],
        [37.54, 'scale(0.95)'],
        [[39.23, 100], 'scale(1)'],
    ],
    { duration: LINK_SECONDS, ease: 'easeInOut' },
);

const tap = ([hidden, shown, pressed, gone]: readonly [number, number, number, number]) =>
    heldKeyframes(
        [
            [[0, hidden], 'translate(-50%,-50%) scale(1.8)', 0],
            [shown, 'translate(-50%,-50%) scale(1)', 1],
            [pressed, 'translate(-50%,-50%) scale(0.75)', 1],
            [[gone, 100], 'translate(-50%,-50%) scale(1.9)', 0],
        ],
        { duration: LINK_SECONDS, ease: 'easeInOut' },
    );
export const CHAT_TAP = tap([33.08, 35.77, 37.54, 39.62]);
export const PAGE_TAP = tap([44.62, 46.92, 48.85, 50.77]);

export const PAGE_OPENS = heldKeyframes(
    [
        [[0, 38.46], 'translateY(102%)', 1],
        [96.15, null, 1],
        [[41.92, 100], 'translateY(0%)'],
        [[99.23, 100], null, 0],
    ],
    { duration: LINK_SECONDS, ease: [0.25, 0.9, 0.3, 1], rest: { opacity: 1 } },
);

export const LATE_PHOTO_MOVES = [0, 1, 2].map((photo) => {
    const start = photo * 5;
    return heldKeyframes(
        [
            [[0, start + 50.77], 'translate(var(--ax),var(--ay)) rotate(0deg) scale(0.5)', 0],
            [start + 53.08, `${AT_PHONE} scale(1.08)`, 1],
            [start + 54.62, `${AT_PHONE} scale(1.04)`, 1],
            [start + 60.77, `${AT_ALBUM} scale(1.06)`, 1],
            [start + 62.31, `${AT_ALBUM} scale(1)`, 1],
            [[start + 63.08, 100], `${AT_ALBUM} scale(1)`, 0],
        ],
        { duration: LINK_SECONDS, ease: [0.45, 0, 0.3, 1] },
    );
});

export const LATE_ARRIVAL_MOVES = [0, 1, 2].map((photo) =>
    heldKeyframes(
        [
            [[0, photo * 5 + 61.92], null, 0],
            [[photo * 5 + 62.69, 95.38], null, 1],
            [[99.23, 100], null, 0],
        ],
        { duration: LINK_SECONDS, ease: 'easeOut', rest: { opacity: 1 } },
    ),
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
export const ARROW_NOD = heldKeyframes(
    [
        [0, 'translateY(0px)'],
        [45, 'translateY(13px)'],
        [100, 'translateY(0px)'],
    ],
    { duration: 1.5, delay: 1.7, ease: 'easeInOut' },
);

// ---- The small icons.

export const ICON_MOVES = {
    lock: heldKeyframes(
        [
            [[0, 12], 'translateY(-4px)'],
            [[24, 88], 'translateY(0px)'],
            [100, 'translateY(-4px)'],
        ],
        { duration: 4, ease: 'easeInOut', rest: { transform: 'translateY(0px)' } },
    ),
    star: heldKeyframes(
        [
            [0, 'scale(0.7) rotate(0deg)', 0.6],
            [50, 'scale(1.15) rotate(20deg)', 1],
            [100, 'scale(0.7) rotate(0deg)', 0.6],
        ],
        { duration: 3, ease: 'easeInOut', rest: { opacity: 1, transform: 'scale(1) rotate(0deg)' } },
    ),
    down: heldKeyframes(
        [
            [0, 'translateY(-3px)'],
            [50, 'translateY(2px)'],
            [100, 'translateY(-3px)'],
        ],
        { duration: 2.4, ease: 'easeInOut', rest: { transform: 'translateY(0px)' } },
    ),
    paper: heldKeyframes(
        [
            [0, 'translateY(-5px)'],
            [[35, 80], 'translateY(0px)'],
            [100, 'translateY(-5px)'],
        ],
        { duration: 3.6, ease: 'easeInOut', rest: { transform: 'translateY(0px)' } },
    ),
    card: heldKeyframes(
        [
            [0, 'translateX(0px) rotate(0deg)'],
            [50, 'translateX(2px) rotate(9deg)'],
            [100, 'translateX(0px) rotate(0deg)'],
        ],
        { duration: 3.4, ease: 'easeInOut' },
    ),
    tick: heldKeyframes(
        [
            [[0, 10], null, 0],
            [[30, 90], null, 1],
            [100, null, 0],
        ],
        { duration: 3.4, ease: 'easeInOut', rest: { opacity: 1 } },
    ),
} satisfies Record<string, SiteMove>;

// ---- Try it: the code is scanned and photos fly into the phone.

const TRY_SECONDS = 5.5;

export const TRY_CODE = heldKeyframes(
    [
        [[0, 6], 'translateY(0px) rotate(0deg) scale(1)'],
        [10, 'translateY(-7px) rotate(-4deg) scale(1)'],
        [14, 'translateY(-9px) rotate(4deg) scale(1)'],
        [18, 'translateY(-7px) rotate(-2.5deg) scale(1)'],
        [[22, 46], 'translateY(-6px) rotate(0deg) scale(1)'],
        [50, 'translateY(-16px) rotate(0deg) scale(1.07)'],
        [54, 'translateY(0px) rotate(0deg) scale(0.98)'],
        [[58, 100], 'translateY(0px) rotate(0deg) scale(1)'],
    ],
    { duration: TRY_SECONDS, ease: 'easeInOut' },
);

export const TRY_FRAME = heldKeyframes(
    [
        [[0, 16], 'scale(1.35)', 0],
        [[23, 44], 'scale(1)', 1],
        [50, 'scale(1.04)', 1],
        [84, 'scale(1)', 1],
        [[94, 100], 'scale(1.05)', 0],
    ],
    { duration: TRY_SECONDS, ease: [0.3, 1.3, 0.5, 1], rest: { opacity: 1, transform: 'scale(1)' } },
);

export const TRY_SCAN = heldKeyframes(
    [
        [[0, 23], 'translateY(-20px)', 0],
        [26, null, 1],
        [43, 'translateY(130px)', 1],
        [[46, 100], 'translateY(130px)', 0],
    ],
    { duration: TRY_SECONDS, ease: 'easeInOut' },
);

export const TRY_PHONE = heldKeyframes(
    [
        [[0, 66], 'translateY(0px) rotate(0deg)'],
        [72, 'translateY(-9px) rotate(1deg)'],
        [78, 'translateY(2px) rotate(0deg)'],
        [[84, 100], 'translateY(0px) rotate(0deg)'],
    ],
    { duration: TRY_SECONDS, ease: 'easeInOut' },
);

export const TRY_PHOTO_MOVES = [0, 1, 2, 3].map((photo) =>
    heldKeyframes(
        [
            [[0, 48], 'translate(var(--qx),var(--qy)) rotate(0deg) scale(0.3)', 0],
            [[54, 58], 'translate(calc(var(--qx) + var(--zx)),calc(var(--qy) + var(--zy))) rotate(var(--zr)) scale(1)', 1],
            [67, 'translate(var(--tx),var(--ty)) rotate(0deg) scale(0.5)', 1],
            [[70, 100], 'translate(var(--tx),var(--ty)) rotate(0deg) scale(0.2)', 0],
        ],
        { duration: TRY_SECONDS, delay: photo * 0.16, ease: [0.4, 0, 0.3, 1] },
    ),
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

export const CARD_FINDER = heldKeyframes(
    [
        [[0, 10], 'scale(1.16)', 0.4],
        [19, 'scale(1)', 1],
        [30, 'scale(1.04)'],
        [[36, 100], 'scale(1)', 1],
    ],
    { duration: QR_CARDS_SECONDS, ease: 'easeInOut' },
);

export const CARD_SCAN = heldKeyframes(
    [
        [[0, 17], 'translateY(calc(var(--reach)*-1))', 0],
        [19, null, 1],
        [32, 'translateY(var(--reach))', 1],
        [[35, 100], 'translateY(var(--reach))', 0],
    ],
    { duration: QR_CARDS_SECONDS, ease: 'easeInOut' },
);

export const CARD_ADDRESS = heldKeyframes(
    [
        [[0, 34], 'translateX(-50%) scale(0.7)', 0],
        [[38, 45], 'translateX(-50%) scale(1)', 1],
        [48, 'translateX(-50%) scale(0.88)'],
        [[51, 100], 'translateX(-50%) scale(1)', 1],
    ],
    { duration: QR_CARDS_SECONDS, ease: 'easeOut' },
);

// The page slides open from the bottom of the phone: the window goes up while the page inside it stays put.
const pageOpens = (closed: string) =>
    heldKeyframes(
        [
            [[0, 50], closed],
            [[60, 100], 'translateY(0%)'],
        ],
        { duration: QR_CARDS_SECONDS, ease: [0.3, 0.8, 0.3, 1] },
    );
export const CARD_PAGE_WINDOW = pageOpens('translateY(100%)');
export const CARD_PAGE = pageOpens('translateY(-100%)');
export const CARD_PAGE_FADE = heldKeyframes(
    [
        [[0, 97], null, 1],
        [100, null, 0],
    ],
    { duration: QR_CARDS_SECONDS, ease: [0.3, 0.8, 0.3, 1], rest: { opacity: 1 } },
);

// ---- The day: a line goes through five moments.

export const QR_DAY_SECONDS = 8;

const lineMove = (axis: 'X' | 'Y') =>
    heldKeyframes(
        [
            [0, `scale${axis}(0)`],
            ...[0, 1, 2, 3, 4].map((step): HeldFrame => [[step * 17 + 2, step * 17 + 12], `scale${axis}(${(step * 2 + 1) / 10})`]),
            [[86, 97], `scale${axis}(1)`, 1],
            [100, `scale${axis}(1)`, 0],
        ],
        { duration: QR_DAY_SECONDS, ease: 'easeInOut', rest: { opacity: 1 } },
    );
export const DAY_LINE_ACROSS = lineMove('X');
export const DAY_LINE_DOWN = lineMove('Y');

export const DAY_PHOTO_MOVES = [0, 1, 2, 3, 4].map((step) =>
    heldKeyframes(
        [
            [[0, step * 17], 'translateY(0px) rotate(var(--r)) scale(1)'],
            [[step * 17 + 4, step * 17 + 11], 'translateY(var(--up)) rotate(0deg) scale(var(--sc))'],
            [[step * 17 + 16, 100], 'translateY(0px) rotate(var(--r)) scale(1)'],
        ],
        { duration: QR_DAY_SECONDS, ease: 'easeInOut' },
    ),
);

export const DAY_DOT_MOVES = [0, 1, 2, 3, 4].map((step) =>
    heldKeyframes(
        [
            [[0, step * 17 + 1], 'scale(1)'],
            [step * 17 + 3, 'scale(1.45)'],
            [[step * 17 + 6, 100], 'scale(1)'],
        ],
        { duration: QR_DAY_SECONDS, ease: 'easeInOut' },
    ),
);

export const DAY_DOT_COLOR_MOVES = [0, 1, 2, 3, 4].map((step) =>
    heldKeyframes(
        [
            [[0, step * 17 + 1], null, 0],
            [[step * 17 + 3, 96], null, 1],
            [100, null, 0],
        ],
        { duration: QR_DAY_SECONDS, ease: 'easeInOut' },
    ),
);

// ---- Comparison: the ticks of our column pop in, row after row.

export const COMPARE_TICK_MOVES = [0, 1, 2, 3, 4, 5, 6, 7].map((row) =>
    heldKeyframes(
        [
            [0, 'scale(0)'],
            [5, 'scale(1.18)'],
            [[8, 94], 'scale(1)'],
            [[99, 100], 'scale(0)'],
        ],
        { duration: 9, delay: row * 0.25, ease: [0.3, 1.5, 0.5, 1], rest: { transform: 'scale(1)' } },
    ),
);

// A new card design wipes in from the left: the window comes in while the card inside it stays put.
const WIPE = { duration: 0.75, ease: [0.6, 0, 0.3, 1] } as const;
export const CARD_WIPE: SiteMove = { animate: { transform: ['translateX(-100%)', 'translateX(0%)'] }, transition: WIPE };
export const CARD_WIPE_INNER: SiteMove = { animate: { transform: ['translateX(100%)', 'translateX(0%)'] }, transition: WIPE };
