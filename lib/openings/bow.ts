import { isWide, type Size } from '@/lib/openings/opening';
import { EASE_MOVE, START_MOVES, type Timeline } from '@/lib/openings/timeline';

// Where the ribbon, its bow and the title are, in pixels of the screen.
export type BowLayout = {
    wide: boolean;
    screen: Size;
    // The ribbon's middle down the screen, and how wide it is.
    ribbon: { top: number; width: number };
    bow: number;
    title: Size & { size: number; top: number };
    hint: number;
};

// How far under the bow's middle its tails hang: 124 of the drawing's 260 units (parts/Bow).
const TAILS = 124 / 260;

export function bowLayout(screen: Size): BowLayout {
    const { width: W, height: H } = screen;
    const wide = isWide(screen);
    const unit = wide ? 1 : Math.min(1.5, Math.max(0.8, W / 390));
    // Never taller than the space above the title.
    const bow = Math.min((wide ? 330 : 270) * unit, H * 0.5);
    // Never wider than the knot, which is small where the screen is short.
    const ribbon = { top: H * 0.4, width: Math.min((wide ? 34 : 28) * unit, bow * 0.11) };
    // The title's place, which starts lower where the tails would reach into it.
    const middle = H * (wide ? 0.67 : 0.66);
    const above = Math.max(middle - H * 0.12, ribbon.top + bow * TAILS);
    const below = middle + H * 0.12;
    return {
        wide,
        screen,
        ribbon,
        bow,
        title: { size: 42 * unit, top: (above + below) / 2, width: W * 0.88, height: below - above },
        hint: H - 60,
    };
}

// When the cover starts to lift away.
const LIFTS = 1330;

const STILL = { transform: 'none', opacity: 1 };

// One loop pulled through the knot, and one tail falling. `side` is -1 on the left and 1 on the right.
const loop = (side: number): Keyframe[] => [
    STILL,
    { transform: `rotate(${14 * side}deg) scale(.86,.7)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${14 * side}px,34px) rotate(${48 * side}deg) scale(.3,.25)`, opacity: 0 },
];
const tail = (side: number): Keyframe[] => [STILL, { transform: `translate(${34 * side}px,46px) rotate(${-16 * side}deg)`, opacity: 0 }];

// The bow unties, the ribbon slides off both sides and the cover lifts away.
export function bowTimeline(): Timeline {
    const unties = { duration: 820, delay: 120, easing: EASE_MOVE };
    const falls = { duration: 760, delay: 260, easing: EASE_MOVE };
    const slides = { duration: 820, delay: 760, easing: EASE_MOVE };
    return {
        moves: [
            ...START_MOVES,
            // What hides the page under the cover, until the cover moves off it: before that the cover may not hide it all,
            // still fading in or pressed a little smaller than the screen.
            { part: 'base', frames: [{ opacity: 0 }, { opacity: 0 }], duration: 1, delay: LIFTS, easing: 'linear' },
            { part: 'loopLeft', frames: loop(-1), ...unties },
            { part: 'loopRight', frames: loop(1), ...unties },
            { part: 'tailLeft', frames: tail(-1), ...falls },
            { part: 'tailRight', frames: tail(1), ...falls },
            { part: 'knot', frames: [STILL, { transform: 'scale(.7)', opacity: 0 }], duration: 320, delay: 560, easing: 'ease-out' },
            { part: 'ribbonLeft', frames: [{ transform: 'translateX(0)' }, { transform: 'translateX(-102%)' }], ...slides },
            { part: 'ribbonRight', frames: [{ transform: 'translateX(0)' }, { transform: 'translateX(102%)' }], ...slides },
            {
                part: 'cover',
                frames: [{ transform: 'translateY(0)' }, { transform: 'translateY(-106%)' }],
                duration: 1150,
                delay: LIFTS,
                easing: 'cubic-bezier(.7,0,.15,1)',
            },
        ],
        fade: { delay: 2480, duration: 0 },
    };
}
