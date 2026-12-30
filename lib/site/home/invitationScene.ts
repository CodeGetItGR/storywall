import { hop, shake } from '@/lib/site/home/moves';
import type { ScenePiece } from '@/lib/site/home/scene';
import { loopSteps } from '@/lib/site/home/steps';
import type { SiteMove } from '@/lib/site/motion/types';

// The icons take turns: each one moves once every eight seconds, half a second after the one before.
const ROUND_SECONDS = 8;

function spin(seconds: number, delay: number): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'rotate(0deg) scale(1)' }],
            [2.5, { transform: 'rotate(-18deg) scale(1.15)' }],
            [9.38, { transform: 'rotate(372deg) scale(1.2)' }],
            [11.5, { transform: 'rotate(356deg) scale(1.08)' }],
            [13.75, { transform: 'rotate(360deg) scale(1)' }],
            [100, { transform: 'rotate(360deg) scale(1)' }],
        ],
        { delay },
    );
}

function pulse(seconds: number, delay: number): SiteMove {
    return loopSteps(
        seconds,
        [
            [0, { transform: 'scale(1)' }],
            [2, { transform: 'scale(0.86)' }],
            [5, { transform: 'scale(1.28)' }],
            [7.5, { transform: 'scale(1.08)' }],
            [9.75, { transform: 'scale(1.16)' }],
            [13.75, { transform: 'scale(1)' }],
            [100, { transform: 'scale(1)' }],
        ],
        { delay },
    );
}

// The light behind an icon while it moves.
export function iconGlow(delay: number): SiteMove {
    return loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 0 }],
            [3.75, { opacity: 1 }],
            [8.75, { opacity: 1 }],
            [16.88, { opacity: 0 }],
            [100, { opacity: 0 }],
        ],
        { delay, ease: 'easeOut' },
    );
}

export const INVITATION_ICONS: readonly (ScenePiece & { delay: number; loop: SiteMove })[] = [
    { art: 'icon-calendar', at: [59.979, 1.765, 7.135], delay: 0.3, loop: hop(ROUND_SECONDS, 0.3) },
    { art: 'icon-pin', at: [85.005, 7.255, 6.101], delay: 0.8, loop: hop(ROUND_SECONDS, 0.8) },
    { art: 'icon-gift', at: [86.867, 30.882, 8.273], delay: 1.3, loop: shake(ROUND_SECONDS, 1.3) },
    { art: 'icon-clock', at: [85.212, 45, 7.135], delay: 1.8, loop: spin(ROUND_SECONDS, 1.8) },
    { art: 'icon-qr', at: [87.073, 62.255, 10.083], delay: 2.3, loop: pulse(ROUND_SECONDS, 2.3) },
    { art: 'icon-quiz', at: [75.284, 87.647, 8.79], delay: 2.8, loop: shake(ROUND_SECONDS, 2.8) },
    { art: 'icon-camera', at: [53.257, 89.314, 6.722], delay: 3.3, loop: pulse(ROUND_SECONDS, 3.3) },
    { art: 'icon-glass', at: [4.757, 72.549, 6.825], delay: 3.8, loop: shake(ROUND_SECONDS, 3.8) },
    { art: 'icon-photos', at: [0.207, 57.451, 10.807], delay: 4.3, loop: pulse(ROUND_SECONDS, 4.3) },
    { art: 'icon-church', at: [4.033, 39.314, 8.221], delay: 4.8, loop: hop(ROUND_SECONDS, 4.8) },
    { art: 'icon-rsvp', at: [1.138, 15.294, 9.514], delay: 5.3, loop: shake(ROUND_SECONDS, 5.3) },
];
