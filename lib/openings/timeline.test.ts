import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubAnimations } from '@/lib/openings/__fixtures__/animations';
import { fadeAway, playTimeline, type Timeline } from '@/lib/openings/timeline';

const TIMELINE: Timeline = {
    moves: [{ part: 'card', frames: [{ opacity: 0 }, { opacity: 1 }], duration: 100, delay: 20, easing: 'linear' }],
    fade: { delay: 120, duration: 50 },
};

function draw() {
    const root = document.createElement('div');
    root.innerHTML = '<i data-part="shadow card"></i><i data-part="card"></i><i data-part="cardboard"></i>';
    return root;
}

afterEach(() => vi.unstubAllGlobals());

describe('playTimeline', () => {
    it('moves every part with the name, then fades the whole', async () => {
        const played = stubAnimations();
        const root = draw();
        const onEnd = vi.fn();
        playTimeline(root, TIMELINE, onEnd);

        expect(played.map(({ element }) => element)).toEqual([root.children[0], root.children[1], root]);
        expect(played[0].options).toMatchObject({ duration: 100, delay: 20, fill: 'forwards' });
        expect(played[2].options).toMatchObject({ delay: 120, duration: 50 });

        expect(onEnd).not.toHaveBeenCalled();
        played[2].finish();
        await vi.waitFor(() => expect(onEnd).toHaveBeenCalledTimes(1));
    });

    it('says nothing once stopped', async () => {
        const played = stubAnimations();
        const onEnd = vi.fn();
        const stop = playTimeline(draw(), TIMELINE, onEnd);
        stop();
        played[2].finish();
        await Promise.resolve();
        expect(onEnd).not.toHaveBeenCalled();
        expect(played.every(({ cancel }) => cancel.mock.calls.length === 1)).toBe(true);
    });

    it('ends at once in a browser without animations', () => {
        const onEnd = vi.fn();
        playTimeline(draw(), TIMELINE, onEnd);
        expect(onEnd).toHaveBeenCalledTimes(1);
    });
});

describe('fadeAway', () => {
    it('ends at once without an element or animations', () => {
        const onEnd = vi.fn();
        fadeAway(null, 250, onEnd);
        fadeAway(draw(), 250, onEnd);
        expect(onEnd).toHaveBeenCalledTimes(2);
    });
});
