import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { arrive } from '@/lib/designs/runtime/arrive';
import { throwStars } from '@/lib/designs/runtime/stars';

vi.mock('@/lib/designs/runtime/stars', () => ({ throwStars: vi.fn() }));

// jsdom has no animations: each comes with the mark that starts it.
type Fake = { effect: { getComputedTiming: () => { endTime: number } }; finished: Promise<void>; finish: () => void; end: () => void };
function movement(endTime = 1700): Fake {
    let end = () => {};
    const finished = new Promise<void>((resolve) => (end = resolve));
    return { effect: { getComputedTiming: () => ({ endTime }) }, finished, finish: vi.fn(() => end()), end };
}

const scrollIntoView = vi.fn();
let wish: HTMLElement;
let inside: HTMLElement;
beforeEach(() => {
    document.body.innerHTML = '<div id="wish" data-new="" data-burst="stars"><i data-appear="pop"></i></div>';
    wish = document.getElementById('wish')!;
    inside = wish.querySelector('i')!;
    // Where the wish is when it is asked: its movement starts it somewhere else.
    wish.scrollIntoView = (options) => scrollIntoView(options, wish.hasAttribute('data-new'));
});
afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
});

const moves = ({ always = [], rise = [], pop = [] }: Partial<Record<'always' | 'rise' | 'pop', Fake[]>>) => {
    wish.getAnimations = () =>
        [...always, ...(wish.hasAttribute('data-new') ? rise : []), ...(inside.hasAttribute('data-seen') ? pop : [])] as unknown as Animation[];
};
const isNew = () => wish.hasAttribute('data-new');

describe('a wish that was just sent', () => {
    it('keeps its mark until its last movement ends, then throws its stars', async () => {
        const [short, long] = [movement(900), movement()];
        moves({ rise: [short, long] });
        const done = arrive(wish, false);
        expect(isNew()).toBe(true);
        short.end();
        await Promise.resolve();
        expect([isNew(), vi.mocked(throwStars).mock.calls.length]).toEqual([true, 0]);
        long.end();
        await done;
        expect(isNew()).toBe(false);
        expect(throwStars).toHaveBeenCalledExactlyOnceWith(wish);
    });

    // The designer's burst while the balloon still settles.
    it('throws its stars when the design says, once', async () => {
        vi.useFakeTimers();
        wish.style.setProperty('--burst-delay', '1.5s');
        const rise = movement();
        moves({ rise: [rise] });
        const done = arrive(wish, false);
        vi.advanceTimersByTime(1499);
        expect(throwStars).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect([isNew(), vi.mocked(throwStars).mock.calls.length]).toEqual([true, 1]);
        rise.end();
        await done;
        expect([isNew(), vi.mocked(throwStars).mock.calls.length]).toEqual([false, 1]);
    });

    it('doesn’t wait for one that never ends', async () => {
        const rise = movement();
        moves({ always: [movement(Infinity)], rise: [rise] });
        const done = arrive(wish, false);
        rise.end();
        await done;
        expect(isNew()).toBe(false);
    });

    // It would wait unseen until a fifth of it is on screen, and then pop on its way up.
    it('doesn’t also appear as the others did', async () => {
        const [rise, pop] = [movement(), movement(620)];
        moves({ rise: [rise], pop: [pop] });
        const done = arrive(wish, false);
        expect(inside.hasAttribute('data-seen')).toBe(true);
        expect(pop.finish).toHaveBeenCalled();
        expect(rise.finish).not.toHaveBeenCalled();
        rise.end();
        await done;
    });

    it('is brought into view where it will stand, not where its movement starts', async () => {
        await arrive(wish, false);
        expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'center', inline: 'center', behavior: 'smooth' }, false);
    });

    it('loses its mark at once when its styles move nothing', async () => {
        await arrive(wish, false);
        expect(isNew()).toBe(false);
    });

    it('is simply there with movement off: no mark, no stars', () => {
        moves({ rise: [movement()] });
        void arrive(wish, true);
        expect(isNew()).toBe(false);
        expect(throwStars).not.toHaveBeenCalled();
        expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'center', inline: 'center', behavior: 'instant' }, false);
    });

    it('throws no stars when its design didn’t ask for them, or when it has left the page', async () => {
        delete wish.dataset.burst;
        await arrive(wish, false);
        wish.dataset.burst = 'stars';
        const done = arrive(wish, false);
        wish.remove();
        await done;
        expect(throwStars).not.toHaveBeenCalled();
    });
});
