import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { stubAnimations } from '@/lib/openings/__fixtures__/animations';
import { fadeAway, holdTimeline, playTimeline, type Timeline } from '@/lib/openings/timeline';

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

// Promises nobody handled, once every waiting one has settled.
function watchRejections() {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    onTestFinished(() => void process.off('unhandledRejection', unhandled));
    return async () => {
        await new Promise((resolve) => setTimeout(resolve));
        return unhandled.mock.calls;
    };
}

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

    it('says nothing once stopped half-way, and leaves nothing unhandled', async () => {
        const played = stubAnimations();
        const unhandled = watchRejections();
        const onEnd = vi.fn();
        const stop = playTimeline(draw(), TIMELINE, onEnd);
        stop();
        await expect(played[2].finished).rejects.toMatchObject({ name: 'AbortError' });
        expect(await unhandled()).toEqual([]);
        expect(onEnd).not.toHaveBeenCalled();
        expect(played.every(({ cancel }) => cancel.mock.calls.length === 1)).toBe(true);
    });

    it('says nothing when it is stopped just as it ends', async () => {
        const played = stubAnimations();
        const onEnd = vi.fn();
        const stop = playTimeline(draw(), TIMELINE, onEnd);
        played[2].finish();
        stop();
        await expect(played[2].finished).resolves.toBeUndefined();
        expect(onEnd).not.toHaveBeenCalled();
    });

    it('ends once without a fade', async () => {
        const played = stubAnimations();
        const onEnd = vi.fn();
        playTimeline(draw(), { ...TIMELINE, fade: { delay: 120, duration: 0 } }, onEnd);
        expect(played[2].frames).toEqual([]);
        expect(played[2].options).toMatchObject({ delay: 120, duration: 0 });
        expect(onEnd).not.toHaveBeenCalled();
        played[2].finish();
        await vi.waitFor(() => expect(onEnd).toHaveBeenCalled());
        expect(onEnd).toHaveBeenCalledTimes(1);
    });

    it('ends at once in a browser without animations', () => {
        const onEnd = vi.fn();
        playTimeline(draw(), TIMELINE, onEnd);
        expect(onEnd).toHaveBeenCalledTimes(1);
    });
});

describe('holdTimeline', () => {
    it('stops every part at the moment and leaves out the fade', async () => {
        const played = stubAnimations();
        const unhandled = watchRejections();
        holdTimeline(draw(), TIMELINE, 60);

        const [first, second, fade] = played;
        for (const { pause, currentTime, commitStyles, cancel } of [first, second]) {
            expect(currentTime).toBe(60);
            expect(pause).toHaveBeenCalledTimes(1);
            expect(commitStyles).toHaveBeenCalledTimes(1);
            expect(cancel).toHaveBeenCalledTimes(1);
            // The styles are kept before the animation goes.
            expect(commitStyles.mock.invocationCallOrder[0]).toBeLessThan(cancel.mock.invocationCallOrder[0]);
        }
        expect(fade.cancel).toHaveBeenCalledTimes(1);
        expect(fade.commitStyles).not.toHaveBeenCalled();
        expect(await unhandled()).toEqual([]);
    });
});

describe('fadeAway', () => {
    it('ends at once without an element or animations', () => {
        const onEnd = vi.fn();
        fadeAway(null, 250, onEnd);
        fadeAway(draw(), 250, onEnd);
        expect(onEnd).toHaveBeenCalledTimes(2);
    });

    it('fades the whole element where nothing is marked', async () => {
        const played = stubAnimations();
        const root = draw();
        const onEnd = vi.fn();
        fadeAway(root, 250, onEnd);
        expect(played.map(({ element }) => element)).toEqual([root]);
        expect(played[0].frames).toEqual([{ opacity: 1 }, { opacity: 0 }]);
        expect(onEnd).not.toHaveBeenCalled();
        played[0].finish();
        await vi.waitFor(() => expect(onEnd).toHaveBeenCalledTimes(1));
    });

    // Opacity on an ancestor would take the blur from frosted glass at once.
    it('fades only the marked parts, each from where it is, and ends once after all of them', async () => {
        const played = stubAnimations();
        const root = draw();
        root.innerHTML = '<div><i data-fades></i></div><i data-fades style="opacity: 0.4"></i><i></i>';
        const onEnd = vi.fn();
        fadeAway(root, 250, onEnd);
        expect(played.map(({ element }) => element)).toEqual(Array.from(root.querySelectorAll('[data-fades]')));
        expect(played[1].frames).toEqual([{ opacity: '0.4' }, { opacity: 0 }]);
        expect(played[1].options).toMatchObject({ duration: 250, fill: 'forwards' });
        played[0].finish();
        await new Promise((resolve) => setTimeout(resolve));
        expect(onEnd).not.toHaveBeenCalled();
        played[1].finish();
        await vi.waitFor(() => expect(onEnd).toHaveBeenCalledTimes(1));
    });

    it('ends once when the fades are cancelled', async () => {
        const played = stubAnimations();
        const root = draw();
        root.innerHTML = '<i data-fades></i><i data-fades></i>';
        const onEnd = vi.fn();
        fadeAway(root, 250, onEnd);
        played.forEach((animation) => (animation as unknown as Animation).cancel());
        await vi.waitFor(() => expect(onEnd).toHaveBeenCalled());
        expect(onEnd).toHaveBeenCalledTimes(1);
    });
});
