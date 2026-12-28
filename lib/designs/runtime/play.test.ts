import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { play } from '@/lib/designs/runtime/play';
import { throwStars } from '@/lib/designs/runtime/stars';

// jsdom has no animations: an element here gets the ones a test gives it once its mark is on.
type FakeAnimation = {
    effect: { getComputedTiming: () => { endTime: number } };
    playState: string;
    finished: Promise<void>;
    play: () => void;
    end: () => void;
    stop: () => void;
};

function animation(endTime: number): FakeAnimation {
    let end = () => {};
    let stop = () => {};
    const finished = new Promise<void>((resolve, reject) => {
        end = resolve;
        stop = () => reject(new Error('stopped'));
    });
    const one: FakeAnimation = {
        effect: { getComputedTiming: () => ({ endTime }) },
        playState: 'running',
        finished,
        play: vi.fn(() => void (one.playState = 'running')),
        end: () => {
            one.playState = 'finished';
            end();
        },
        stop,
    };
    return one;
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

// A carousel that rocks for a moment and hurries for longer.
it('starts what is already over again at a tap while the rest goes on, and lasts no longer for it', async () => {
    const [ride, rock, hurry] = [animation(Infinity), animation(700), animation(2600)];
    const carousel = figure([], [ride, rock, hurry]);
    const first = play(carousel, 'faster');
    await play(carousel, 'faster');
    expect(rock.play).not.toHaveBeenCalled();
    rock.end();
    await play(carousel, 'faster');
    expect(rock.play).toHaveBeenCalledTimes(1);
    expect(hurry.play).not.toHaveBeenCalled();
    expect(ride.play).not.toHaveBeenCalled();
    hurry.end();
    await first;
    expect(carousel.dataset.play).toBeUndefined();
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

it('waits for what it moves elsewhere in its section, and for nothing else there', async () => {
    const [flag, jump, dust] = [animation(5000), animation(300), animation(1000)];
    const tiger = figure([], [jump]);
    const section = document.createElement('section');
    section.dataset.dzSection = 'parents';
    section.append(tiger);
    document.body.append(section);
    section.getAnimations = () => (tiger.dataset.play === undefined ? [flag] : [flag, jump, dust]) as unknown as Animation[];
    const done = play(tiger, 'jump');
    jump.end();
    await new Promise((resolve) => setTimeout(resolve));
    expect(tiger.dataset.play).toBe('jump');
    dust.end();
    await done;
    expect(tiger.dataset.play).toBeUndefined();
});

describe('stars', () => {
    let flights: FakeAnimation[] = [];
    let frame: HTMLElement;
    let root: HTMLElement;
    let sky: HTMLElement;
    let lion: HTMLElement;
    const stars = () => [...frame.querySelectorAll<HTMLElement>('.dz_star')];

    beforeEach(() => {
        flights = [];
        HTMLElement.prototype.animate = () => {
            flights.push(animation(1300));
            return flights.at(-1) as unknown as Animation;
        };
        frame = document.createElement('div');
        frame.className = 'dz_frame';
        root = document.createElement('div');
        root.className = 'dz_root';
        root.style.cssText = '--burst-1:rgb(1,1,1);--burst-2:rgb(2,2,2);--burst-3:rgb(3,3,3)';
        lion = figure([], []);
        lion.dataset.burst = 'stars';
        root.append(lion);
        sky = document.createElement('div');
        sky.className = 'dz_sky';
        frame.append(root, sky);
        document.body.append(frame);
    });
    afterEach(() => {
        Reflect.deleteProperty(HTMLElement.prototype, 'animate');
        vi.useRealTimers();
    });

    it('have the colours the figure has, or else the design’s', async () => {
        lion.style.setProperty('--burst-1', 'rgb(9,9,9)');
        await play(lion, 'toss');
        expect([...new Set(stars().map((star) => star.style.backgroundColor))]).toEqual(['rgb(9, 9, 9)', 'rgb(2, 2, 2)', 'rgb(3, 3, 3)']);
    });

    it('have up to five colours', async () => {
        lion.style.cssText = '--burst-4:rgb(4,4,4);--burst-5:rgb(5,5,5)';
        await play(lion, 'toss');
        expect([...new Set(stars().map((star) => star.style.backgroundColor))]).toEqual([1, 2, 3, 4, 5].map((n) => `rgb(${n}, ${n}, ${n})`));
    });

    it.each([
        ['34', 34],
        ['16', 16],
        // Nobody would see more, and a slow phone would stand still.
        ['5000', 60],
        ['0', 20],
        ['many', 20],
    ])('are as many as the design says: %s', async (count, flying) => {
        lion.style.setProperty('--burst-count', count);
        await play(lion, 'toss');
        expect(stars()).toHaveLength(flying);
    });

    // The hat goes up, and the stars come when it has landed at the lion's feet.
    it.each(['1.1s', '1100ms'])('wait as long as the design says: %s', (wait) => {
        vi.useFakeTimers();
        lion.style.setProperty('--burst-delay', wait);
        void play(lion, 'toss');
        vi.advanceTimersByTime(1099);
        expect(stars()).toHaveLength(0);
        vi.advanceTimersByTime(1);
        expect(stars()).toHaveLength(20);
    });

    it('don’t come out of a figure that has gone in the meantime', () => {
        vi.useFakeTimers();
        lion.style.setProperty('--burst-delay', '1s');
        void play(lion, 'toss');
        lion.remove();
        vi.advanceTimersByTime(1000);
        expect(stars()).toHaveLength(0);
    });

    it('fly again with what a tap starts again, and only then', async () => {
        const [rock, hurry] = [animation(700), animation(2600)];
        lion.getAnimations = () => (lion.dataset.play === undefined ? [] : [rock, hurry]) as unknown as Animation[];
        void play(lion, 'faster');
        void play(lion, 'faster');
        expect(stars()).toHaveLength(20);
        rock.end();
        void play(lion, 'faster');
        expect(stars()).toHaveLength(40);
        hurry.end();
    });

    // A box that came and went with them would have the browser style the whole page anew, twice.
    it('fly in the box that is always there for them, and leave nothing behind', async () => {
        await play(lion, 'toss');
        expect(stars()).toHaveLength(20);
        expect(stars().every((star) => star.parentElement === sky)).toBe(true);
        expect([...frame.children]).toEqual([root, sky]);
        const [first, ...others] = flights;
        first.end();
        await new Promise((resolve) => setTimeout(resolve));
        expect(stars()).toHaveLength(19);
        others.forEach((flight) => flight.stop());
        await new Promise((resolve) => setTimeout(resolve));
        expect(sky.hasChildNodes()).toBe(false);
    });

    // A balloon throws nine from under the finger, and the end of a game thirty.
    it('are as many as asked, from the point that was tapped', () => {
        const starts: string[] = [];
        HTMLElement.prototype.animate = (steps) => {
            starts.push(String((steps as Keyframe[])[0].transform));
            return animation(1300) as unknown as Animation;
        };
        const box = (left: number, top: number, width: number, height: number) => () => new DOMRect(left, top, width, height);
        sky.getBoundingClientRect = box(10, -200, 370, 4000);
        lion.getBoundingClientRect = box(110, 300, 80, 100);
        throwStars(lion, { count: 9, at: { x: 120, y: 340 } });
        expect(stars()).toHaveLength(9);
        expect(new Set(starts)).toEqual(new Set(['translate(110px,540px) scale(.2)']));
        starts.length = 0;
        throwStars(lion, { count: 30 });
        expect(stars()).toHaveLength(39);
        expect(new Set(starts)).toEqual(new Set(['translate(140px,545px) scale(.2)']));
        starts.length = 0;
        lion.style.setProperty('--burst-y', '80%');
        throwStars(lion);
        expect(new Set(starts)).toEqual(new Set(['translate(140px,580px) scale(.2)']));
    });

    // Among the sections, their box would be the last one: "section:last-child" would let go of its style while they fly.
    it('fly outside the design’s own elements', async () => {
        await play(lion, 'toss');
        expect([...root.children]).toEqual([lion]);
        expect(stars()).toHaveLength(20);
    });
});
