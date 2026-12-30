import { beat, drift, flicker } from '@/lib/site/home/moves';
import type { ScenePiece } from '@/lib/site/home/scene';
import { loopSteps } from '@/lib/site/home/steps';
import type { SiteMove } from '@/lib/site/motion/types';

// One round: the code is scanned, the page opens, four photos fly into the gallery. It rests with all four in place.
const ROUND_SECONDS = 13.5;
const REST = 90;

export const QR_BEHIND: readonly ScenePiece[] = [
    { art: 'qr-faded-left', at: [1.784, 22.965, 24.46], loop: drift(8) },
    { art: 'qr-faded-top', at: [51.268, 1.285, 15.634], loop: drift(6, -4) },
    {
        art: 'qr-post-top',
        at: [63.474, -0.6, 34.507],
        origin: '42% 43%',
        loop: loopSteps(
            ROUND_SECONDS,
            [
                [0, { transform: 'scale(1)' }],
                [22.22, { transform: 'scale(1)' }],
                [23.7, { transform: 'scale(1.04)' }],
                [26.67, { transform: 'scale(1)' }],
                [100, { transform: 'scale(1)' }],
            ],
            { rest: REST },
        ),
    },
    { art: 'qr-faded-right', at: [83.005, 26.307, 19.39], loop: drift(7, -2) },
    {
        art: 'qr-post-low',
        at: [44.413, 71.894, 37.418],
        origin: '42% 43%',
        loop: loopSteps(
            ROUND_SECONDS,
            [
                [0, { transform: 'scale(1)' }],
                [53.33, { transform: 'scale(1)' }],
                [54.81, { transform: 'scale(1.04)' }],
                [57.78, { transform: 'scale(1)' }],
                [100, { transform: 'scale(1)' }],
            ],
            { rest: REST },
        ),
    },
];

export const QR_FRONT: readonly ScenePiece[] = [
    {
        art: 'qr-father',
        at: [79.531, 47.558, 20.469],
        origin: '35% 40%',
        loop: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 1, transform: 'scale(1) rotate(0deg)' }],
                [47.04, { opacity: 1, transform: 'scale(1) rotate(0deg)' }],
                [48.52, { opacity: 0, transform: 'scale(0.9) rotate(0deg)' }],
                [68.15, { opacity: 0, transform: 'scale(0.9) rotate(0deg)' }],
                [70.37, { opacity: 1, transform: 'scale(1.08) rotate(2deg)' }],
                [72.59, { opacity: 1, transform: 'scale(1) rotate(0deg)' }],
                [100, { opacity: 1, transform: 'scale(1) rotate(0deg)' }],
            ],
            { rest: REST },
        ),
    },
    { art: 'qr-fire', at: [84.507, 40.874, 10.188], origin: '20% 25%', loop: flicker(1.9) },
    { art: 'qr-heart-small', at: [62.066, 1.285, 6.901], origin: '25% 22%', loop: beat(2.4, 1.2) },
    { art: 'qr-heart', at: [44.977, 91.688, 8.826], origin: '30% 29%', loop: beat(2.4) },
];

// The code coming closer while it is scanned.
export const QR_CODE_LIFT = loopSteps(
    ROUND_SECONDS,
    [
        [0, { transform: 'translate(0%, 0%)' }],
        [3.3, { transform: 'translate(0%, -20.17%)' }],
        [4.8, { transform: 'translate(0%, -18.01%)' }],
        [11.5, { transform: 'translate(0%, -18.01%)' }],
        [15, { transform: 'translate(0%, 1.26%)' }],
        [16.8, { transform: 'translate(0%, 0%)' }],
        [100, { transform: 'translate(0%, 0%)' }],
    ],
    { rest: REST },
);
export const QR_LINE_LIFT = loopSteps(
    ROUND_SECONDS,
    [
        [0, { transform: 'translate(0%, 0%)' }],
        [3.3, { transform: 'translate(0%, -32.14%)' }],
        [4.8, { transform: 'translate(0%, -28.69%)' }],
        [11.5, { transform: 'translate(0%, -28.69%)' }],
        [15, { transform: 'translate(0%, 2.01%)' }],
        [16.8, { transform: 'translate(0%, 0%)' }],
        [100, { transform: 'translate(0%, 0%)' }],
    ],
    { rest: REST },
);
export const QR_FRAME = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'translate(0%, 0%) scale(1.28)' }],
        [0.7, { opacity: 0, transform: 'translate(0%, 0%) scale(1.28)' }],
        [3.3, { opacity: 1, transform: 'translate(0%, -22.15%) scale(1)' }],
        [4.8, { opacity: 0.55, transform: 'translate(0%, -19.78%) scale(1.05)' }],
        [6.5, { opacity: 1, transform: 'translate(0%, -19.78%) scale(1)' }],
        [8.2, { opacity: 0.55, transform: 'translate(0%, -19.78%) scale(1.05)' }],
        [10, { opacity: 1, transform: 'translate(0%, -19.78%) scale(0.95)' }],
        [11.5, { opacity: 1, transform: 'translate(0%, -19.78%) scale(1.06)' }],
        [14, { opacity: 0, transform: 'translate(0%, 0%) scale(1.18)' }],
        [100, { opacity: 0, transform: 'translate(0%, 0%) scale(1.18)' }],
    ],
    { rest: REST },
);
export const QR_LINE = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'translate(0%, -100%)' }],
        [2.22, { opacity: 0, transform: 'translate(0%, -100%)' }],
        [3.33, { opacity: 1 }],
        [10, { opacity: 1, transform: 'translate(0%, 233%)' }],
        [11.85, { opacity: 0, transform: 'translate(0%, 233%)' }],
        [100, { opacity: 0, transform: 'translate(0%, 233%)' }],
    ],
    { rest: REST },
);
export const QR_TAP = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'scale(1.7)' }],
        [12.96, { opacity: 0, transform: 'scale(1.7)' }],
        [15.19, { opacity: 1, transform: 'scale(1)' }],
        [16.3, { opacity: 1, transform: 'scale(0.78)' }],
        [17.78, { opacity: 0.8, transform: 'scale(1.1)' }],
        [20.37, { opacity: 0, transform: 'scale(1.6)' }],
        [100, { opacity: 0, transform: 'scale(1.6)' }],
    ],
    { ease: 'easeOut', rest: REST },
);

// The gallery moving down by one row of photos, twice.
export const QR_GALLERY = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'translate(0%, 0%)' }],
        [2.96, { opacity: 1 }],
        [20, { transform: 'translate(0%, 0%)' }],
        [23.7, { transform: 'translate(0%, 38.478%)' }],
        [43.7, { transform: 'translate(0%, 38.478%)' }],
        [47.41, { transform: 'translate(0%, 76.957%)' }],
        [95.56, { opacity: 1, transform: 'translate(0%, 76.957%)' }],
        [99.26, { opacity: 0, transform: 'translate(0%, 76.957%)' }],
        [100, { opacity: 0, transform: 'translate(0%, 76.957%)' }],
    ],
    { ease: [0.3, 0, 0.2, 1], rest: REST },
);
// Each photo: its flight to the gallery, and its place there.
export const QR_PHOTOS: readonly { art: ScenePiece['art']; column: 0 | 1; row: 0 | 1; fly: SiteMove; land: SiteMove }[] = [
    {
        art: 'qr-photo-1',
        column: 1,
        row: 1,
        fly: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'translate(220%, -268%) rotate(10.6deg) scale(1.05)' }],
                [23.7, { opacity: 0, transform: 'translate(220%, -268%) rotate(10.6deg) scale(1.05)' }],
                [24.81, { opacity: 1, transform: 'translate(220%, -276%) rotate(10.6deg) scale(1.16)' }],
                [28.15, { opacity: 1, transform: 'translate(124%, -168%) rotate(-5.3deg) scale(1.15)' }],
                [31.48, { opacity: 1, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
                [31.85, { opacity: 0, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
                [100, { opacity: 0, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
            ],
            { ease: [0.45, 0.05, 0.4, 1], rest: REST },
        ),
        land: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'scale(1)' }],
                [31.11, { opacity: 0, transform: 'scale(1)' }],
                [31.33, { opacity: 1, transform: 'scale(1.07)' }],
                [32.96, { opacity: 1, transform: 'scale(1)' }],
                [100, { opacity: 1, transform: 'scale(1)' }],
            ],
            { ease: 'easeOut', rest: REST },
        ),
    },
    {
        art: 'qr-photo-2',
        column: 0,
        row: 1,
        fly: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'translate(188%, -314%) rotate(-9deg) scale(0.55)' }],
                [31.11, { opacity: 0, transform: 'translate(188%, -314%) rotate(-9deg) scale(0.55)' }],
                [32.22, { opacity: 1, transform: 'translate(188%, -322%) rotate(-9deg) scale(0.61)' }],
                [35.56, { opacity: 1, transform: 'translate(108%, -191%) rotate(4.5deg) scale(0.9)' }],
                [38.89, { opacity: 1, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
                [39.26, { opacity: 0, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
                [100, { opacity: 0, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
            ],
            { ease: [0.45, 0.05, 0.4, 1], rest: REST },
        ),
        land: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'scale(1)' }],
                [38.52, { opacity: 0, transform: 'scale(1)' }],
                [38.74, { opacity: 1, transform: 'scale(1.07)' }],
                [40.37, { opacity: 1, transform: 'scale(1)' }],
                [100, { opacity: 1, transform: 'scale(1)' }],
            ],
            { ease: 'easeOut', rest: REST },
        ),
    },
    {
        art: 'qr-photo-3',
        column: 1,
        row: 0,
        fly: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'translate(276%, 33%) rotate(15deg) scale(0.86)' }],
                [47.41, { opacity: 0, transform: 'translate(276%, 33%) rotate(15deg) scale(0.86)' }],
                [48.52, { opacity: 1, transform: 'translate(276%, 25%) rotate(15deg) scale(0.95)' }],
                [51.85, { opacity: 1, transform: 'translate(152%, -18%) rotate(-7.5deg) scale(1.05)' }],
                [55.19, { opacity: 1, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
                [55.56, { opacity: 0, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
                [100, { opacity: 0, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
            ],
            { ease: [0.45, 0.05, 0.4, 1], rest: REST },
        ),
        land: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'scale(1)' }],
                [54.81, { opacity: 0, transform: 'scale(1)' }],
                [55.04, { opacity: 1, transform: 'scale(1.07)' }],
                [56.67, { opacity: 1, transform: 'scale(1)' }],
                [100, { opacity: 1, transform: 'scale(1)' }],
            ],
            { ease: 'easeOut', rest: REST },
        ),
    },
    {
        art: 'qr-photo-4',
        column: 0,
        row: 0,
        fly: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'translate(213%, 236%) rotate(-9.8deg) scale(1)' }],
                [54.81, { opacity: 0, transform: 'translate(213%, 236%) rotate(-9.8deg) scale(1)' }],
                [55.93, { opacity: 1, transform: 'translate(213%, 228%) rotate(-9.8deg) scale(1.1)' }],
                [59.26, { opacity: 1, transform: 'translate(120%, 84%) rotate(4.9deg) scale(1.12)' }],
                [62.59, { opacity: 1, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
                [62.96, { opacity: 0, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
                [100, { opacity: 0, transform: 'translate(0%, 0%) rotate(0deg) scale(1)' }],
            ],
            { ease: [0.45, 0.05, 0.4, 1], rest: REST },
        ),
        land: loopSteps(
            ROUND_SECONDS,
            [
                [0, { opacity: 0, transform: 'scale(1)' }],
                [62.22, { opacity: 0, transform: 'scale(1)' }],
                [62.44, { opacity: 1, transform: 'scale(1.07)' }],
                [64.07, { opacity: 1, transform: 'scale(1)' }],
                [100, { opacity: 1, transform: 'scale(1)' }],
            ],
            { ease: 'easeOut', rest: REST },
        ),
    },
];
