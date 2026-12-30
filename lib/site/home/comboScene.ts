import { drift, flicker, look, nudge, sway } from '@/lib/site/home/moves';
import type { ScenePiece } from '@/lib/site/home/scene';
import { loopSteps, popIn } from '@/lib/site/home/steps';
import type { SiteMove } from '@/lib/site/motion/types';

const icon = (delay: number) => popIn(delay, { from: 0.3, seconds: 0.55, overshoot: 1.6 });
const card = (delay: number) => popIn(delay, { from: 0.3, seconds: 0.6, overshoot: 1.5 });

function hopNow(seconds: number, delay: number): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'translate(0%, 0%) scale(1)' }],
            [3, { transform: 'translate(0%, -20%) scale(1.15)' }],
            [6, { transform: 'translate(0%, 0%) scale(1.12, 1.04)' }],
            [8.5, { transform: 'translate(0%, -5%) scale(1.05)' }],
            [11, { transform: 'translate(0%, 0%) scale(1)' }],
            [100, { transform: 'translate(0%, 0%) scale(1)' }],
        ],
        { delay },
    );
}
function shakeNow(seconds: number, delay: number): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'rotate(0deg) scale(1)' }],
            [2.5, { transform: 'rotate(-11deg) scale(1.14)' }],
            [5, { transform: 'rotate(9deg) scale(1.16)' }],
            [8, { transform: 'rotate(-4deg) scale(1.06)' }],
            [11, { transform: 'rotate(0deg) scale(1)' }],
            [100, { transform: 'rotate(0deg) scale(1)' }],
        ],
        { delay },
    );
}

export const COMBO_BEHIND: readonly ScenePiece[] = [
    { art: 'icon-camera', at: [23.211, 6.894, 5.167], pop: icon(1.5), loop: shakeNow(9, 4.65) },
    { art: 'combo-rsvp', at: [5.485, 9.424, 8.108], pop: icon(1.65), loop: hopNow(9, 5.1) },
    { art: 'icon-photos', at: [5.167, 46.073, 8.307], pop: icon(1.95), loop: hopNow(9, 6) },
    { art: 'icon-quiz', at: [-0.318, 25.305, 6.757], pop: icon(1.8), loop: shakeNow(9, 5.55) },
    { art: 'icon-pin', at: [52.146, 89.092, 4.69], pop: icon(2.55), loop: hopNow(9, 7.8) },
    { art: 'icon-glass', at: [6.836, 64.747, 5.246], pop: icon(2.1), loop: shakeNow(9, 6.45) },
    { art: 'icon-qr', at: [11.129, 84.206, 7.75], pop: icon(2.25), loop: hopNow(9, 6.9) },
    { art: 'icon-gift', at: [40.859, 88.831, 6.359], pop: icon(2.4), loop: shakeNow(9, 7.35) },
    { art: 'icon-calendar', at: [35.692, 6.37, 5.485], pop: icon(1.35), loop: hopNow(9, 4.2) },
    { art: 'combo-post', at: [46.979, 2.356, 31.359], origin: '42% 42%', pop: card(1.4), loop: drift(8, 3) },
    { art: 'combo-likes', at: [63.037, 81.675, 30.763], origin: '43% 38%', pop: card(2.35), loop: drift(7, 3.5) },
];

export const COMBO_FRONT: readonly ScenePiece[] = [
    { art: 'feed-fire', at: [46.741, 45.113, 9.459], origin: '22% 28%', pop: card(2), loop: flicker(1.9, 2.7) },
    { art: 'combo-note', at: [86.804, 36.213, 12.281], origin: '35% 35%', pop: card(2.15), loop: sway(3, 2.8) },
    { art: 'combo-eyes', at: [60.811, -0.436, 11.526], origin: '27% 32%', pop: card(1.7), loop: look(4, 3.2) },
];

export const COMBO_SONG_POP = card(2.05);
export const COMBO_SONG_NUDGE = nudge(9, 8);
export const COMBO_REPLY_POP = card(1.85);
export const COMBO_REPLY_NUDGE = nudge(9, 5);

// The two phones click together over the plus.
function clickIn(from: number, tilt: number): SiteMove {
    const at = (share: number, turn: number) => `translate(${from * share}%, 0%) rotate(${tilt * turn}deg)`;
    return {
        initial: { opacity: 0, transform: at(1, 1) },
        animate: { opacity: [0, 1, 1], transform: [at(1, 1), at(0.114, 0.167), at(-0.0455, -0.111), at(0, 0)] },
        transition: {
            opacity: { duration: 1.3, times: [0, 0.25, 1], ease: 'linear' },
            transform: { duration: 1.3, times: [0, 0.68, 0.8, 1], ease: [[0.2, 0.7, 0.4, 1], [0.6, 0, 0.9, 0.6], 'easeOut'] },
        },
    };
}
export const COMBO_LEFT_IN = clickIn(-66.5, -9);
export const COMBO_RIGHT_IN = clickIn(66.5, 9);
export const COMBO_PLUS_IN: SiteMove = {
    initial: { opacity: 0, transform: 'scale(0) rotate(-180deg)' },
    animate: { opacity: 1, transform: 'scale(1) rotate(0deg)' },
    transition: { delay: 1.02, duration: 0.8, ease: [0.3, 1.5, 0.5, 1] },
};
export const COMBO_PLUS_PULSE = loopSteps(
    7,
    [
        [0, { transform: 'scale(1)' }],
        [7, { transform: 'scale(0.9)' }],
        [12, { transform: 'scale(1.17)' }],
        [18, { transform: 'scale(0.98)' }],
        [24, { transform: 'scale(1)' }],
        [100, { transform: 'scale(1)' }],
    ],
    { delay: 3.2 },
);
// The flash of the click itself, once.
export const COMBO_CLICK: SiteMove = {
    initial: { opacity: 0, transform: 'scale(0.5)' },
    animate: { opacity: [0, 1, 0], transform: ['scale(0.5)', 'scale(2.9)'] },
    transition: { delay: 1.05, duration: 1, ease: 'easeOut', opacity: { delay: 1.05, duration: 1, times: [0, 0.25, 1], ease: 'easeOut' } },
};
export const COMBO_FLASH = loopSteps(
    7,
    [
        [0, { opacity: 0, transform: 'scale(0.8)' }],
        [9, { opacity: 0, transform: 'scale(0.8)' }],
        [11, { opacity: 0.75 }],
        [26, { opacity: 0, transform: 'scale(2.2)' }],
        [100, { opacity: 0, transform: 'scale(2.2)' }],
    ],
    { delay: 3.2, ease: 'easeOut' },
);
export const COMBO_LEFT_NUDGE = loopSteps(
    7,
    [
        [0, { transform: 'translate(0%, 0%) rotate(0deg)' }],
        [6, { transform: 'translate(-3.323%, 0%) rotate(-0.6deg)' }],
        [10, { transform: 'translate(1.511%, 0%) rotate(0.4deg)' }],
        [20, { transform: 'translate(0%, 0%) rotate(0deg)' }],
        [100, { transform: 'translate(0%, 0%) rotate(0deg)' }],
    ],
    { delay: 3.2 },
);
export const COMBO_RIGHT_NUDGE = loopSteps(
    7,
    [
        [0, { transform: 'translate(0%, 0%) rotate(0deg)' }],
        [6, { transform: 'translate(3.323%, 0%) rotate(0.6deg)' }],
        [10, { transform: 'translate(-1.511%, 0%) rotate(-0.4deg)' }],
        [20, { transform: 'translate(0%, 0%) rotate(0deg)' }],
        [100, { transform: 'translate(0%, 0%) rotate(0deg)' }],
    ],
    { delay: 3.2 },
);
