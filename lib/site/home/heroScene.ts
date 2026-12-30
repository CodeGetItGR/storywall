import { beat, clink, flicker, look, sway } from '@/lib/site/home/moves';
import type { ScenePiece } from '@/lib/site/home/scene';
import { loopSteps, popIn } from '@/lib/site/home/steps';
import type { SiteMove } from '@/lib/site/motion/types';

// A photo card rising and tilting.
function float(rise: string, tilt: string, seconds: number, delay: number): SiteMove {
    const start = 'translate(0%, 0%) rotate(0deg)';
    return loopSteps(
        seconds,
        [
            [0, { transform: start }],
            [50, { transform: `translate(0%, ${rise}) rotate(${tilt})` }],
            [100, { transform: start }],
        ],
        { delay },
    );
}

// A row of comments sliding to one side.
function slide(side: string, delay: number): SiteMove {
    return loopSteps(
        6,
        [
            [0, { transform: 'translate(0%, 0%)' }],
            [50, { transform: `translate(${side}, -5%)` }],
            [100, { transform: 'translate(0%, 0%)' }],
        ],
        { delay },
    );
}

// Drawn before the phone, so behind it.
export const HERO_BEHIND: readonly ScenePiece[] = [
    { art: 'hero-post', at: [70.883, -3.304, 19.537], pop: popIn(0.35), loop: float('-1.4%', '1.6deg', 7.4, -1) },
    { art: 'hero-post-faded', at: [44.833, 63.571, 24.65], pop: popIn(0.45), loop: float('2.2%', '-1.5deg', 8, -3) },
    { art: 'hero-row', at: [45.533, 24.018, 19.968], pop: popIn(0.6), loop: slide('-5%', -2) },
];

export const HERO_FRONT: readonly ScenePiece[] = [
    { art: 'hero-fire', at: [46.609, 11.875, 8.934], origin: '72% 50%', pop: popIn(0.7), loop: flicker(1.9) },
    { art: 'hero-heart', at: [65.823, 0.982, 9.257], origin: '73% 22%', pop: popIn(0.85), loop: beat(2.4) },
    { art: 'hero-likes', at: [77.718, 27.232, 19.914], pop: popIn(0.8), loop: slide('4%', -4) },
    { art: 'hero-eyes', at: [86.652, 39.196, 9.526], origin: '70% 30%', pop: popIn(0.95), loop: look(3.6) },
    { art: 'hero-glasses', at: [47.47, 47.679, 12.002], origin: '62% 55%', pop: popIn(0.75), loop: clink(4, 1.2) },
    { art: 'hero-heart-low', at: [74.381, 78.75, 9.042], origin: '75% 25%', pop: popIn(1), loop: beat(2.4, 1.2) },
    { art: 'hero-note', at: [64.424, 80.357, 13.778], origin: '62% 40%', pop: popIn(1.05), loop: sway(2.8) },
];

// The hand with the phone: slides in, then sways.
export const HERO_PHONE_IN: SiteMove = {
    initial: { opacity: 0, transform: 'translate(7%, 9%)' },
    animate: { opacity: 1, transform: 'translate(0%, 0%)' },
    transition: { duration: 0.9, ease: [0.2, 0.8, 0.2, 1] },
};
export const HERO_PHONE_SWAY = loopSteps(7, [
    [0, { transform: 'rotate(0deg)' }],
    [50, { transform: 'rotate(0.9deg)' }],
    [100, { transform: 'rotate(0deg)' }],
]);

// One round of the phone's screen: the menu opens and closes, then the feed scrolls down and back up.
const ROUND_SECONDS = 25.8;
const HERO_LINEAR = { ease: 'linear' } as const;

export const HERO_SCROLL = loopSteps(
    ROUND_SECONDS,
    [
        [0, { transform: 'translate(0%, 0%)' }],
        [17.05, { transform: 'translate(0%, 0%)' }, [0.45, 0.05, 0.8, 0.75]],
        [17.83, { transform: 'translate(0%, -3.322%)' }, [0.17, 0.7, 0.28, 1]],
        [23.65, { transform: 'translate(0%, -13.842%)' }],
        [29.07, { transform: 'translate(0%, -13.842%)' }, [0.45, 0.05, 0.8, 0.75]],
        [29.85, { transform: 'translate(0%, -16.191%)' }, [0.17, 0.7, 0.28, 1]],
        [35.66, { transform: 'translate(0%, -23.633%)' }],
        [43.41, { transform: 'translate(0%, -23.633%)' }, [0.3, 0, 0.25, 1]],
        [46.9, { transform: 'translate(0%, -27.015%)' }],
        [51.16, { transform: 'translate(0%, -27.015%)' }, [0.45, 0.05, 0.8, 0.75]],
        [51.94, { transform: 'translate(0%, -32.42%)' }, [0.17, 0.7, 0.28, 1]],
        [58.53, { transform: 'translate(0%, -49.534%)' }],
        [67.44, { transform: 'translate(0%, -49.534%)' }, [0.45, 0.05, 0.8, 0.75]],
        [68.21, { transform: 'translate(0%, -53.775%)' }, [0.17, 0.7, 0.28, 1]],
        [74.42, { transform: 'translate(0%, -67.203%)' }],
        [83.72, { transform: 'translate(0%, -67.203%)' }, [0.45, 0.05, 0.8, 0.75]],
        [84.5, { transform: 'translate(0%, -57.473%)' }, [0.17, 0.7, 0.28, 1]],
        [87.6, { transform: 'translate(0%, -26.659%)' }],
        [87.98, { transform: 'translate(0%, -26.659%)' }, [0.45, 0.05, 0.8, 0.75]],
        [88.76, { transform: 'translate(0%, -20.261%)' }, [0.17, 0.7, 0.28, 1]],
        [93.21, { transform: 'translate(0%, 0%)' }],
        [100, { transform: 'translate(0%, 0%)' }],
    ],
    HERO_LINEAR,
);
export const HERO_MENU_SHADE = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0 }],
        [6.78, { opacity: 0 }],
        [7.56, { opacity: 1 }],
        [16.09, { opacity: 1 }],
        [16.86, { opacity: 0 }],
        [100, { opacity: 0 }],
    ],
    HERO_LINEAR,
);
export const HERO_MENU_ITEMS: readonly SiteMove[] = [
    loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 0, transform: 'translate(0%, 22%) scale(0.92)' }, [0.34, 1.4, 0.64, 1]],
            [7.33, { opacity: 0, transform: 'translate(0%, 22%) scale(0.92)' }, [0.34, 1.4, 0.64, 1]],
            [8.41, { opacity: 1, transform: 'translate(0%, 0%) scale(1)' }],
            [16.09, { opacity: 1, transform: 'translate(0%, 0%) scale(1)' }],
            [16.86, { opacity: 0, transform: 'translate(0%, 14%) scale(0.95)' }],
            [100, { opacity: 0, transform: 'translate(0%, 14%) scale(0.95)' }],
        ],
        HERO_LINEAR,
    ),
    loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 0, transform: 'translate(0%, 22%) scale(0.92)' }, [0.34, 1.4, 0.64, 1]],
            [7.05, { opacity: 0, transform: 'translate(0%, 22%) scale(0.92)' }, [0.34, 1.4, 0.64, 1]],
            [8.14, { opacity: 1, transform: 'translate(0%, 0%) scale(1)' }],
            [16.09, { opacity: 1, transform: 'translate(0%, 0%) scale(1)' }],
            [16.86, { opacity: 0, transform: 'translate(0%, 14%) scale(0.95)' }],
            [100, { opacity: 0, transform: 'translate(0%, 14%) scale(0.95)' }],
        ],
        HERO_LINEAR,
    ),
    loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 0, transform: 'translate(0%, 22%) scale(0.92)' }, [0.34, 1.4, 0.64, 1]],
            [6.78, { opacity: 0, transform: 'translate(0%, 22%) scale(0.92)' }, [0.34, 1.4, 0.64, 1]],
            [7.87, { opacity: 1, transform: 'translate(0%, 0%) scale(1)' }],
            [16.09, { opacity: 1, transform: 'translate(0%, 0%) scale(1)' }],
            [16.86, { opacity: 0, transform: 'translate(0%, 14%) scale(0.95)' }],
            [100, { opacity: 0, transform: 'translate(0%, 14%) scale(0.95)' }],
        ],
        HERO_LINEAR,
    ),
];
export const HERO_PLUS_PRESS = loopSteps(
    ROUND_SECONDS,
    [
        [0, { transform: 'scale(1)' }],
        [5.81, { transform: 'scale(1)' }],
        [6.32, { transform: 'scale(0.84)' }],
        [7.05, { transform: 'scale(1)' }],
        [15.31, { transform: 'scale(1)' }],
        [15.81, { transform: 'scale(0.88)' }],
        [16.47, { transform: 'scale(1)' }],
        [100, { transform: 'scale(1)' }],
    ],
    HERO_LINEAR,
);
export const HERO_PLUS_TURN = loopSteps(
    ROUND_SECONDS,
    [
        [0, { transform: 'rotate(0deg)' }],
        [6.59, { transform: 'rotate(0deg)' }],
        [7.48, { transform: 'rotate(45deg)' }],
        [15.97, { transform: 'rotate(45deg)' }],
        [16.74, { transform: 'rotate(0deg)' }],
        [100, { transform: 'rotate(0deg)' }],
    ],
    HERO_LINEAR,
);
// The ring that asks for a tap.
export const HERO_RING = loopSteps(
    2.6,
    [
        [0, { opacity: 0.9, transform: 'scale(1)' }],
        [70, { opacity: 0, transform: 'scale(2.1)' }],
        [100, { opacity: 0, transform: 'scale(2.1)' }],
    ],
    { ease: 'easeOut' },
);
