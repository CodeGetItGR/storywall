import { loopSteps } from '@/lib/site/home/steps';
import type { SiteMove } from '@/lib/site/motion/types';

// The movements several drawings of the home page share.

// A flame.
export function flicker(seconds: number, delay = 0): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'scale(1) rotate(0deg) translate(0%, 0%)' }],
            [25, { transform: 'scale(1.05, 0.97) rotate(-3deg) translate(0%, 0%)' }],
            [50, { transform: 'scale(0.97, 1.09) rotate(0deg) translate(0%, -2%)' }],
            [75, { transform: 'scale(1.03, 0.99) rotate(3deg) translate(0%, 0%)' }],
            [100, { transform: 'scale(1) rotate(0deg) translate(0%, 0%)' }],
        ],
        { delay },
    );
}

// A heart: two beats, then a rest.
export function beat(seconds: number, delay = 0): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'scale(1)' }],
            [12, { transform: 'scale(1.17)' }],
            [24, { transform: 'scale(1)' }],
            [35, { transform: 'scale(1.1)' }],
            [46, { transform: 'scale(1)' }],
            [100, { transform: 'scale(1)' }],
        ],
        { delay },
    );
}

// The surprised face turning left and right.
export function look(seconds: number, delay = 0): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'rotate(0deg) scale(1)' }],
            [15, { transform: 'rotate(-9deg) scale(1.05)' }],
            [30, { transform: 'rotate(9deg) scale(1.05)' }],
            [45, { transform: 'rotate(-5deg) scale(1)' }],
            [60, { transform: 'rotate(0deg) scale(1)' }],
            [100, { transform: 'rotate(0deg) scale(1)' }],
        ],
        { delay },
    );
}

// Two glasses touching.
export function clink(seconds: number, delay = 0): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'rotate(0deg) scale(1)' }],
            [6, { transform: 'rotate(-7deg) scale(1)' }],
            [13, { transform: 'rotate(6deg) scale(1.04)' }],
            [20, { transform: 'rotate(-4deg) scale(1)' }],
            [28, { transform: 'rotate(2deg) scale(1)' }],
            [40, { transform: 'rotate(0deg) scale(1)' }],
            [100, { transform: 'rotate(0deg) scale(1)' }],
        ],
        { delay },
    );
}

// A music note.
export function sway(seconds: number, delay = 0): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'rotate(-5deg) translate(0%, 0%)' }],
            [50, { transform: 'rotate(6deg) translate(0%, -7%)' }],
            [100, { transform: 'rotate(-5deg) translate(0%, 0%)' }],
        ],
        { delay },
    );
}

// A photo hanging in the air.
export function drift(seconds: number, delay = 0): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'translate(0%, 0%) rotate(0deg)' }],
            [50, { transform: 'translate(0%, -1.8%) rotate(-1.2deg)' }],
            [100, { transform: 'translate(0%, 0%) rotate(0deg)' }],
        ],
        { delay },
    );
}

// A card asking for a look.
export function nudge(seconds: number, delay = 0): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'translate(0%, 0%) scale(1) rotate(0deg)' }],
            [4, { transform: 'translate(0%, -6%) scale(1.09) rotate(-1.5deg)' }],
            [8, { transform: 'translate(0%, -4%) scale(1.06) rotate(1.5deg)' }],
            [12, { transform: 'translate(0%, -3%) scale(1.05) rotate(0deg)' }],
            [17, { transform: 'translate(0%, 0%) scale(1) rotate(0deg)' }],
            [100, { transform: 'translate(0%, 0%) scale(1) rotate(0deg)' }],
        ],
        { delay },
    );
}

// An icon jumping once.
export function hop(seconds: number, delay = 0): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'translate(0%, 0%) scale(1)' }],
            [2.25, { transform: 'translate(0%, 6%) scale(1.12, 0.9)' }],
            [5, { transform: 'translate(0%, -24%) scale(1.18)' }],
            [7.75, { transform: 'translate(0%, 0%) scale(1.2, 1.08)' }],
            [10, { transform: 'translate(0%, -7%) scale(1.12)' }],
            [13.75, { transform: 'translate(0%, 0%) scale(1)' }],
            [100, { transform: 'translate(0%, 0%) scale(1)' }],
        ],
        { delay },
    );
}

// An icon shaking once.
export function shake(seconds: number, delay = 0): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'rotate(0deg) scale(1)' }],
            [1.88, { transform: 'rotate(-13deg) scale(1.18)' }],
            [4.12, { transform: 'rotate(12deg) scale(1.22)' }],
            [6.5, { transform: 'rotate(-8deg) scale(1.18)' }],
            [9, { transform: 'rotate(5deg) scale(1.1)' }],
            [13.75, { transform: 'rotate(0deg) scale(1)' }],
            [100, { transform: 'rotate(0deg) scale(1)' }],
        ],
        { delay },
    );
}
