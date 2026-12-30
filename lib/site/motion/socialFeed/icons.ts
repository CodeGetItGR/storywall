import { type Curve, delayed, keyframes } from '@/lib/site/motion/keyframes';

export const SPRING: Curve = [0.34, 1.56, 0.64, 1];

// The small movements inside the coloured icon tiles.
export const PHOTO_NUDGE = keyframes(
    [
        [0, 'none'],
        [55, 'none'],
        [65, 'translate(-1.5px,2px) rotate(-14deg)'],
        [80, 'translate(1px,-1px) rotate(7deg)'],
        [100, 'none'],
    ],
    { duration: 3.6, ease: SPRING },
);

export const RING_TURN = keyframes(
    [
        [0, 'rotate(0deg)'],
        [100, 'rotate(360deg)'],
    ],
    { duration: 7, ease: 'linear' },
);

export const PLAY_PULSE = keyframes(
    [
        [0, 'scale(1)'],
        [50, 'scale(1.22)'],
        [100, 'scale(1)'],
    ],
    { duration: 2.4, ease: 'easeInOut' },
);

export const HEART_BEAT = keyframes(
    [
        [0, 'scale(1)'],
        [10, 'scale(1.2)'],
        [20, 'scale(.96)'],
        [30, 'scale(1.12)'],
        [40, 'scale(1)'],
        [100, 'scale(1)'],
    ],
    { duration: 1.8, ease: 'easeInOut' },
);

const TINY_HEART = keyframes(
    [
        [0, 'translate(0px,8px) scale(.3)', 0],
        [15, null, 1],
        [50, 'translate(var(--x,-18px),-26px) scale(var(--s,1)) rotate(14deg)', 0],
        [100, 'translate(var(--x,-18px),-26px) scale(var(--s,1)) rotate(14deg)', 0],
    ],
    { duration: 3.6, ease: 'easeOut', rest: { opacity: 0 } },
);
export const tinyHeart = (index: number) => delayed(TINY_HEART, index * 0.35);

const TYPING_DOT = keyframes(
    [
        [0, 'none'],
        [25, 'translateY(-4px)'],
        [55, 'none'],
        [100, 'none'],
    ],
    { duration: 1.5, ease: 'easeInOut' },
);
export const typingDot = (index: number) => delayed(TYPING_DOT, index * 0.16);

export const SHACKLE_CLICK = keyframes(
    [
        [0, 'none'],
        [50, 'none'],
        [62, 'translateY(-4px)'],
        [74, 'translateY(-4px)'],
        [84, 'translateY(1px)'],
        [100, 'none'],
    ],
    { duration: 3.8, ease: SPRING },
);

export const REPOST_TURN = keyframes(
    [
        [0, 'rotate(0deg)'],
        [45, 'rotate(0deg)'],
        [75, 'rotate(360deg)'],
        [100, 'rotate(360deg)'],
    ],
    { duration: 4.2, ease: [0.6, 0, 0.2, 1] },
);

export const SCAN_LINE = keyframes(
    [
        [0, 'translateY(-12px)'],
        [50, 'translateY(12px)'],
        [100, 'translateY(-12px)'],
    ],
    { duration: 2.6, ease: 'easeInOut' },
);

export const UPLOAD_ARROW = keyframes(
    [
        [0, 'none'],
        [45, 'none'],
        [70, 'translateY(-4px)'],
        [85, 'translateY(1px)'],
        [100, 'none'],
    ],
    { duration: 2.2, ease: 'easeInOut' },
);

const TILE = keyframes(
    [
        [0, 'scale(1)'],
        [62, 'scale(1)'],
        [72, 'scale(.45)'],
        [100, 'scale(1)'],
    ],
    { duration: 3.2, ease: SPRING },
);
export const tile = (index: number) => delayed(TILE, index * 0.12);

export const DOWNLOAD_ARROW = keyframes(
    [
        [0, 'none', 1],
        [40, 'none', 1],
        [62, 'translateY(5px)', 0],
        [63, 'translateY(-6px)', 0],
        [82, 'none', 1],
        [100, 'none', 1],
    ],
    { duration: 2.4, ease: 'easeInOut' },
);

export const CHILD_HOP = keyframes(
    [
        [0, 'none'],
        [55, 'none'],
        [65, 'translateY(-4px)'],
        [75, 'none'],
        [84, 'translateY(-3px)'],
        [100, 'none'],
    ],
    { duration: 3, ease: SPRING },
);

export const PAPER_FEED = keyframes(
    [
        [0, 'translateY(-5px)'],
        [35, 'none'],
        [80, 'none'],
        [100, 'translateY(-5px)'],
    ],
    { duration: 3.6, ease: 'easeInOut' },
);

// A tick that is drawn, held and wiped: a window slides over it while the tick inside stands still.
const checkSlide = (from: number) => (duration: number) =>
    keyframes(
        [
            [0, `translateX(${from}%)`],
            [8, `translateX(${from}%)`],
            [28, 'none'],
            [92, 'none'],
            [100, `translateX(${-from}%)`],
        ],
        { duration, ease: 'easeInOut' },
    );
export const checkWindow = checkSlide(-100);
export const checkTick = checkSlide(100);
