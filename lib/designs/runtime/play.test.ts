import { afterEach, expect, it, vi } from 'vitest';

import { play } from '@/lib/designs/runtime/play';

// jsdom has no animations: an element here gets the ones a test gives it once its mark is on.
type FakeAnimation = { effect: { getComputedTiming: () => { endTime: number } }; finished: Promise<void>; end: () => void; stop: () => void };

function animation(endTime: number): FakeAnimation {
    let end = () => {};
    let stop = () => {};
    const finished = new Promise<void>((resolve, reject) => {
        end = resolve;
        stop = () => reject(new Error('stopped'));
    });
    return { effect: { getComputedTiming: () => ({ endTime }) }, finished, end, stop };
}

function figure(always: FakeAnimation[], onPlay: FakeAnimation[]) {
    const element = document.createElement('button');
    document.body.append(element);
    element.getAnimations = vi.fn(() => (element.dataset.play === undefined ? always : [...always, ...onPlay]) as unknown as Animation[]);
    return element;
}

afterEach(() => document.body.replaceChildren());

it('keeps its mark until the last movement ends', async () => {
    const [short, long] = [animation(800), animation(1300)];
    const lion = figure([], [short, long]);
    const done = play(lion, 'toss');
    expect(lion.dataset.play).toBe('toss');
    short.end();
    await Promise.resolve();
    expect(lion.dataset.play).toBe('toss');
    long.end();
    await done;
    expect(lion.dataset.play).toBeUndefined();
});

it('doesn’t wait for a movement that never ends, or that was already going', async () => {
    const nod = animation(Infinity);
    const jump = animation(800);
    const tiger = figure([nod], [animation(Infinity), jump]);
    const done = play(tiger, 'jump');
    jump.end();
    await done;
    expect(tiger.dataset.play).toBeUndefined();
});

it('ignores a second tap while it plays', async () => {
    const jump = animation(800);
    const tiger = figure([], [jump]);
    const first = play(tiger, 'jump');
    await play(tiger, 'rear');
    expect(tiger.dataset.play).toBe('jump');
    jump.end();
    await first;
});

it('ends when a movement is stopped halfway', async () => {
    const jump = animation(800);
    const tiger = figure([], [jump]);
    const done = play(tiger, 'jump');
    jump.stop();
    await done;
    expect(tiger.dataset.play).toBeUndefined();
});

it('ends at once when its styles move nothing', async () => {
    const tiger = figure([], []);
    await play(tiger, 'jump');
    expect(tiger.dataset.play).toBeUndefined();
});
