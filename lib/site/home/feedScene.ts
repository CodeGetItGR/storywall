import { beat, clink, drift, flicker, look, nudge, sway } from '@/lib/site/home/moves';
import type { ScenePiece } from '@/lib/site/home/scene';
import { loopSteps, popIn } from '@/lib/site/home/steps';
import type { SiteMove } from '@/lib/site/motion/types';

const pop = (delay: number) => popIn(delay, { from: 0.5, seconds: 0.65, overshoot: 1.5 });

export const FEED_ROW: ScenePiece = {
    art: 'feed-row',
    at: [59.429, 21.794, 36.85],
    origin: '43% 40%',
    pop: pop(0.4),
    loop: loopSteps(
        6,
        [
            [0, { transform: 'translate(0%, 0%) rotate(0deg)' }],
            [50, { transform: 'translate(3.5%, 0%) rotate(-1deg)' }],
            [100, { transform: 'translate(0%, 0%) rotate(0deg)' }],
        ],
        { delay: 1.5 },
    ),
};

// Between the two phones.
export const FEED_MIDDLE: readonly ScenePiece[] = [
    {
        art: 'feed-story',
        at: [1.631, 12.096, 20.133],
        origin: '33% 37%',
        pop: pop(0.15),
        loop: loopSteps(
            5,
            [
                [0, { transform: 'scale(1) rotate(0deg)' }],
                [10, { transform: 'scale(1.09) rotate(-3deg)' }],
                [20, { transform: 'scale(1.03) rotate(2deg)' }],
                [30, { transform: 'scale(1) rotate(0deg)' }],
                [100, { transform: 'scale(1) rotate(0deg)' }],
            ],
            { delay: 1.5 },
        ),
    },
    { art: 'feed-post', at: [0.102, 50.574, 40.622], origin: '42% 42%', pop: pop(0.6), loop: drift(7, 1.5) },
];

export const FEED_FRONT: readonly ScenePiece[] = [
    { art: 'feed-likes', at: [56.167, 55.162, 40.316], origin: '43% 36%', pop: pop(0.95), loop: nudge(9, 5.2) },
    { art: 'feed-glasses', at: [71.458, 74.453, 15.647], origin: '34% 40%', pop: pop(1.45), loop: clink(4, 2.2) },
    { art: 'feed-eyes', at: [1.937, 29.301, 14.73], origin: '27% 35%', pop: pop(0.3), loop: look(3.6, 1.5) },
    { art: 'feed-fire', at: [2.752, 44.943, 12.13], origin: '22% 28%', pop: pop(0.45), loop: flicker(1.9, 1.3) },
    { art: 'feed-note', at: [81.753, 29.718, 16.004], origin: '33% 40%', pop: pop(0.55), loop: sway(2.8, 1.5) },
    { art: 'feed-heart', at: [83.894, 70.803, 12.538], origin: '23% 28%', pop: pop(1.1), loop: beat(2.4, 1.9) },
];

// The two cards with words.
export const FEED_SONG_POP = pop(0.75);
export const FEED_SONG_NUDGE = nudge(9, 2.6);
export const FEED_REPLY_POP = pop(1.25);
export const FEED_REPLY_NUDGE = nudge(9, 7.8);

// One round of the screens: a new post arrives in the first phone, two hearts in the second.
const ROUND_SECONDS = 12;
// The feed moving up until the posts fill the screen.
export const FEED_SCROLL = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 1, transform: 'translate(0%, 0%)' }, [0.4, 0, 0.2, 1]],
        [28, { opacity: 1, transform: 'translate(0%, 0%)' }, [0.4, 0, 0.2, 1]],
        [39, { opacity: 1, transform: 'translate(0%, -74.531%)' }],
        [90, { opacity: 1, transform: 'translate(0%, -74.531%)' }],
        [94, { opacity: 0, transform: 'translate(0%, -74.531%)' }],
        [94.1, { opacity: 0, transform: 'translate(0%, 0%)' }],
        [96.5, { opacity: 0, transform: 'translate(0%, 0%)' }],
        [98, { opacity: 1, transform: 'translate(0%, 0%)' }],
        [100, { opacity: 1, transform: 'translate(0%, 0%)' }],
    ],
    { ease: 'linear' },
);
// The posts moving down to make room for the new one.
export const FEED_POSTS = loopSteps(
    ROUND_SECONDS,
    [
        [0, { transform: 'translate(0%, -39.627%)' }],
        [28, { transform: 'translate(0%, -39.627%)' }, [0.4, 0, 0.2, 1]],
        [39, { transform: 'translate(0%, 0%)' }],
        [94, { transform: 'translate(0%, 0%)' }],
        [94.1, { transform: 'translate(0%, -39.627%)' }],
        [100, { transform: 'translate(0%, -39.627%)' }],
    ],
    { ease: 'linear' },
);
export const FEED_NEW_PILL = loopSteps(
    ROUND_SECONDS,
    [
        [0, { opacity: 0, transform: 'scale(0.5) translate(0%, 0%) rotate(0deg)' }],
        [15.5, { opacity: 0, transform: 'scale(0.5) translate(0%, 0%) rotate(0deg)' }],
        [17.4, { opacity: 1, transform: 'scale(1.1) translate(0%, 0%) rotate(0deg)' }],
        [18.6, { opacity: 1, transform: 'scale(1) translate(0%, 0%) rotate(0deg)' }],
        [21.5, { opacity: 1, transform: 'scale(1) translate(0%, 0%) rotate(0deg)' }],
        [22.2, { transform: 'scale(1) translate(-5%, 0%) rotate(-4deg)' }],
        [23, { transform: 'scale(1) translate(5%, 0%) rotate(4deg)' }],
        [23.8, { transform: 'scale(1) translate(-4.5%, 0%) rotate(-3.5deg)' }],
        [24.6, { transform: 'scale(1) translate(4%, 0%) rotate(3deg)' }],
        [25.4, { transform: 'scale(1) translate(-2%, 0%) rotate(-1.5deg)' }],
        [26.2, { opacity: 1, transform: 'scale(1) translate(0%, 0%) rotate(0deg)' }],
        [94, { opacity: 1, transform: 'scale(1) translate(0%, 0%) rotate(0deg)' }],
        [94.1, { opacity: 0, transform: 'scale(0.5) translate(0%, 0%) rotate(0deg)' }],
        [100, { opacity: 0, transform: 'scale(0.5) translate(0%, 0%) rotate(0deg)' }],
    ],
    { ease: 'easeOut' },
);
export const FEED_HEARTS: readonly SiteMove[] = [
    loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 0, transform: 'scale(0.3) translate(0%, 0%) rotate(0deg)' }],
            [45.83, { opacity: 0, transform: 'scale(0.3) translate(0%, 0%) rotate(0deg)' }],
            [47.5, { opacity: 1, transform: 'scale(1.25) translate(0%, -25%) rotate(0deg)' }],
            [52.5, { opacity: 1, transform: 'scale(1) translate(18%, -150%) rotate(10deg)' }],
            [57.5, { opacity: 0, transform: 'scale(0.8) translate(-8%, -270%) rotate(-8deg)' }],
            [100, { opacity: 0, transform: 'scale(0.8) translate(-8%, -270%) rotate(-8deg)' }],
        ],
        { ease: 'easeOut' },
    ),
    loopSteps(
        ROUND_SECONDS,
        [
            [0, { opacity: 0, transform: 'scale(0.3) translate(0%, 0%) rotate(0deg)' }],
            [60.83, { opacity: 0, transform: 'scale(0.3) translate(0%, 0%) rotate(0deg)' }],
            [62.5, { opacity: 1, transform: 'scale(1.25) translate(0%, -25%) rotate(0deg)' }],
            [67.5, { opacity: 1, transform: 'scale(1) translate(18%, -150%) rotate(10deg)' }],
            [72.5, { opacity: 0, transform: 'scale(0.8) translate(-8%, -270%) rotate(-8deg)' }],
            [100, { opacity: 0, transform: 'scale(0.8) translate(-8%, -270%) rotate(-8deg)' }],
        ],
        { ease: 'easeOut' },
    ),
];
