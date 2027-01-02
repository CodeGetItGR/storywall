import { type Curve, keyframes } from '@/lib/site/motion/keyframes';

// The host's list: a guest becomes a co-host, a stranger is removed.
const PANEL = 10;
const PANEL_SPRING: Curve = [0.34, 1.4, 0.64, 1];
export const COHOST_BADGE = keyframes(
    [
        [0, 'scale(.5)', 0],
        [19, 'scale(.5)', 0],
        [24, 'none', 1],
        [95, 'none', 1],
        [99, 'none', 0],
        [100, 'none', 0],
    ],
    { duration: PANEL, ease: 'easeOut', rest: { opacity: 0 } },
);
export const STRANGER_LEAVES = keyframes(
    [
        [0, 'none', 1],
        [57, 'none', 1],
        [63, 'translateX(60px)', 0],
        [95, 'translateX(60px)', 0],
        [99.5, 'none', 0],
        [100, 'none', 1],
    ],
    { duration: PANEL, ease: 'easeIn' },
);
export const LIST_CLOSES = keyframes(
    [
        [0, 'none'],
        [60, 'none'],
        [67, 'translateY(-60px)'],
        [96, 'translateY(-60px)'],
        [100, 'none'],
    ],
    { duration: PANEL, ease: [0.4, 0, 0.2, 1] },
);
export const COHOST_CARD = keyframes(
    [
        [0, 'translateX(-26px) scale(.9)', 0],
        [3, 'translateX(-26px) scale(.9)', 0],
        [8, 'none', 1],
        [94, 'none', 1],
        [98, 'none', 0],
        [100, 'none', 0],
    ],
    { duration: PANEL, ease: PANEL_SPRING },
);
export const COHOST_PRESS = keyframes(
    [
        [0, 'none'],
        [14, 'none'],
        [17, 'scale(.93)'],
        [20, 'none'],
        [100, 'none'],
    ],
    { duration: PANEL },
);
// The button's green side, over the coral one.
export const COHOST_GREEN = keyframes(
    [
        [0, null, 0],
        [17, null, 0],
        [21, null, 1],
        [95, null, 1],
        [100, null, 0],
    ],
    { duration: PANEL, rest: { opacity: 0 } },
);
export const COHOST_WORDS = keyframes(
    [
        [0, 'none'],
        [17, 'none'],
        [22, 'translateY(-100%)'],
        [95, 'translateY(-100%)'],
        [99, 'none'],
        [100, 'none'],
    ],
    { duration: PANEL, ease: [0.5, 0, 0.2, 1] },
);
export const REMOVE_CARD = keyframes(
    [
        [0, 'translateX(-26px) scale(.9)', 0],
        [34, 'translateX(-26px) scale(.9)', 0],
        [39, 'none', 1],
        [54, 'none', 1],
        [57, 'rotate(-1.5deg)', 1],
        [65, 'translateX(130px) rotate(9deg)', 0],
        [100, 'translateX(130px) rotate(9deg)', 0],
    ],
    { duration: PANEL, ease: 'easeInOut', rest: { opacity: 0 } },
);
export const REMOVE_PRESS = keyframes(
    [
        [0, 'none'],
        [48, 'none'],
        [52, 'scale(.9)'],
        [56, 'none'],
        [100, 'none'],
    ],
    { duration: PANEL },
);
export const REMOVE_RED = keyframes(
    [
        [0, null, 0],
        [48, null, 0],
        [52, null, 1],
        [100, null, 1],
    ],
    { duration: PANEL, rest: { opacity: 0 } },
);

// The folder: photos drop in one after the other while the bar fills.
export const FOLDER_PHOTOS = 8;
const FOLDER = 9.6;
export const folderPhoto = (index: number) =>
    keyframes(
        [
            [0, 'translate(var(--x),-92%) rotate(calc(var(--r) * 2.4)) scale(.82)', 0],
            [7, null, 1],
            [26, 'translate(var(--x),-34%) rotate(var(--r)) scale(1)'],
            [34, 'translate(0px,14%) rotate(calc(var(--r) * .5)) scale(.96)'],
            [72, 'translate(0px,14%) rotate(calc(var(--r) * .5)) scale(.96)', 1],
            [80, 'translate(0px,30%) rotate(0deg) scale(.9)', 0],
            [100, 'translate(0px,30%) rotate(0deg) scale(.9)', 0],
        ],
        {
            delay: (index - FOLDER_PHOTOS) * (FOLDER / FOLDER_PHOTOS),
            duration: FOLDER,
            ease: [0.45, 0, 0.4, 1],
            rest: { transform: 'translate(calc(var(--x) * .6),-30%) rotate(var(--r))' },
        },
    );
export const FOLDER_FRONT = keyframes(
    [
        [0, 'none'],
        [50, 'skewX(-2.5deg) scaleY(.97)'],
        [100, 'none'],
    ],
    { duration: 1.2, ease: 'easeInOut' },
);
export const FOLDER_BAR = keyframes(
    [
        [0, 'scaleX(0)'],
        [4, 'scaleX(0)'],
        [86, 'scaleX(1)'],
        [97, 'scaleX(1)'],
        [100, 'scaleX(0)'],
    ],
    { duration: FOLDER, ease: 'linear' },
);

// The guest book opens and closes.
const BOOK = { duration: 9, ease: [0.5, 0, 0.2, 1] } as const;
const CLOSED = 'translateX(-25%)';
export const BOOK_SLIDE = keyframes(
    [
        [0, CLOSED],
        [14, CLOSED],
        [30, 'none'],
        [82, 'none'],
        [96, CLOSED],
        [100, CLOSED],
    ],
    { ...BOOK, rest: { transform: CLOSED } },
);
export const BOOK_COVER = keyframes(
    [
        [0, 'rotateY(0deg)'],
        [14, 'rotateY(0deg)'],
        [30, 'rotateY(-180deg)'],
        [82, 'rotateY(-180deg)'],
        [96, 'rotateY(0deg)'],
        [100, 'rotateY(0deg)'],
    ],
    BOOK,
);
