import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { scrollByKey, scrollByOne, type ScrollEnds, showInRow, watchEnds } from '@/lib/designs/runtime/scroll';
import { layRow, stubScrolling } from '@/lib/designs/runtime/testScroll';

let section: HTMLElement;
beforeEach(() => {
    stubScrolling();
    section = document.body.appendChild(document.createElement('section'));
});
afterEach(() => {
    section.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
});

// A phone 390 px wide, with a locomotive and wagons of 264 px that stop in its middle.
const train = (wagons: number, more: Partial<Parameters<typeof layRow>[1]> = {}) =>
    layRow(section, { items: wagons + 1, itemWidth: 264, padding: 20, width: 390, stops: 'center', ...more });
const step = (scroller: HTMLElement, by: 1 | -1) => {
    // A second later, when the last movement is over.
    vi.setSystemTime(Date.now() + 1000);
    scrollByOne(scroller, by, false);
    return scroller.scrollLeft;
};

describe('scrollByOne', () => {
    beforeEach(() => vi.useFakeTimers());

    it('goes to the next thing that stops, and back', () => {
        const { scroller, max } = train(4);
        // Each wagon in the middle, and the last one as far as it goes.
        const middle = (wagon: number) => 20 + 264 * wagon + 132 - 195;
        expect([step(scroller, 1), step(scroller, 1), step(scroller, 1), step(scroller, 1), step(scroller, 1)]).toEqual([
            middle(1),
            middle(2),
            middle(3),
            max,
            max,
        ]);
        expect([step(scroller, -1), step(scroller, -1), step(scroller, -1), step(scroller, -1)]).toEqual([middle(3), middle(2), middle(1), 0]);
    });

    // On a wide screen the first thing that stops can stand a few pixels from the end: a tap there would seem to do nothing.
    it.each([
        ['a tablet', 768, 20, [296, 560, 592], [296, 32, 0]],
        ['a computer', 1280, 80, [200], [0]],
    ])('goes a whole step from an end of the row on %s', (_, width, padding, there, back) => {
        const { scroller } = train(4, { width, padding });
        expect(there.map(() => step(scroller, 1))).toEqual(there);
        expect(back.map(() => step(scroller, -1))).toEqual(back);
    });

    // Where a finger let go of it isn't where it stops.
    it('goes on from wherever it is', () => {
        const { scroller } = train(4);
        scroller.scrollLeft = 300;
        expect(step(scroller, 1)).toBe(20 + 264 * 2 + 132 - 195);
        scroller.scrollLeft = 300;
        expect(step(scroller, -1)).toBe(20 + 264 + 132 - 195);
    });

    it.each([
        ['none end', {}, 20 + 264 * 2 - 390],
        ['start', { scrollPaddingLeft: '20px' }, 264],
        ['start', { scrollPaddingLeft: '10%', scrollMarginLeft: '6px' }, 20 + 264 - 39 - 6],
        ['center', { scrollPaddingRight: '40px' }, 221 + 20],
    ])('knows what stops at its %s, with the design’s margins %j', (stops, margins, first) => {
        expect(step(train(4, { stops, margins }).scroller, 1)).toBe(first);
    });

    it('goes by most of its width when nothing in it stops', () => {
        const { scroller, max } = train(4, { stops: 'none' });
        const first = step(scroller, 1);
        expect(first).toBeGreaterThan(390 / 2);
        expect(first).toBeLessThan(390);
        expect([step(scroller, 1), step(scroller, 1), step(scroller, 1)].at(-1)).toBe(max);
    });

    it('stays where it is when there is nowhere to go', () => {
        expect(step(train(1, { width: 800 }).scroller, 1)).toBe(0);
    });

    // The first tap is still on its way when the second comes, and so is a key that is held.
    it('counts every tap of a quick series', () => {
        const { scroller } = train(12, { glides: true });
        scrollByOne(scroller, 1, false);
        scrollByOne(scroller, 1, false);
        scrollByOne(scroller, 1, false);
        expect(vi.mocked(scroller.scrollTo).mock.lastCall).toEqual([{ left: 20 + 264 * 3 + 132 - 195, behavior: 'smooth' }]);
    });

    it('is there at once with movement off', () => {
        const { scroller } = train(4);
        scrollByOne(scroller, 1, true);
        expect(vi.mocked(scroller.scrollTo).mock.calls).toEqual([[{ left: 221, behavior: 'instant' }]]);
    });
});

describe('scrollByKey', () => {
    it('moves with the arrows, Home and End', () => {
        vi.useFakeTimers();
        const { scroller, max } = train(4);
        const press = (key: string) => {
            vi.setSystemTime(Date.now() + 1000);
            return [scrollByKey(scroller, key, false), scroller.scrollLeft];
        };
        expect(press('ArrowRight')).toEqual([true, 221]);
        expect(press('End')).toEqual([true, max]);
        expect(press('ArrowLeft')).toEqual([true, 749]);
        expect(press('Home')).toEqual([true, 0]);
    });

    it('leaves the other keys to the page, and all of them when everything shows', () => {
        const { scroller } = train(4);
        expect(['ArrowDown', 'PageDown', 'Tab', ' '].map((key) => scrollByKey(scroller, key, false))).toEqual([false, false, false, false]);
        expect(['ArrowRight', 'Home', 'End'].map((key) => scrollByKey(train(1, { width: 800 }).scroller, key, false))).toEqual([false, false, false]);
        expect(scroller.scrollLeft).toBe(0);
    });
});

describe('watchEnds', () => {
    let stop = () => {};
    afterEach(() => stop());
    const watch = () => {
        const told: ScrollEnds[] = [];
        stop = watchEnds(section, (ends) => told.push(ends));
        return told;
    };
    const changed = () => new Promise((done) => setTimeout(done));

    it('says at once and after every move which way there is more', () => {
        const { scroller, max } = train(4);
        const told = watch();
        expect(told.at(-1)).toEqual({ before: false, after: true });
        scroller.scrollLeft = 300;
        scroller.dispatchEvent(new Event('scroll'));
        expect(told.at(-1)).toEqual({ before: true, after: true });
        scroller.scrollLeft = max;
        scroller.dispatchEvent(new Event('scroll'));
        expect(told.at(-1)).toEqual({ before: true, after: false });
    });

    it('says when nothing scrolls', () => {
        train(1, { width: 800 });
        expect(watch().at(-1)).toEqual({ before: false, after: false });
    });

    // The list stands beside the locomotive, inside what scrolls.
    it('sees an item that comes later, and a scroller that does', async () => {
        const told = watch();
        expect(told.at(-1)).toEqual({ before: false, after: false });
        const { add } = train(0, { width: 400 });
        await changed();
        expect(told.at(-1)).toEqual({ before: false, after: false });
        add();
        await changed();
        expect(told.at(-1)).toEqual({ before: false, after: true });
    });

    // What moves in from the side makes the row longer until it is there.
    it('looks again when a movement in it is over', () => {
        const { scroller } = train(0, { width: 400 });
        let width = 900;
        Object.defineProperty(scroller, 'scrollWidth', { get: () => width });
        const told = watch();
        expect(told.at(-1)).toEqual({ before: false, after: true });
        width = 400;
        scroller.querySelector('i')!.dispatchEvent(new Event('animationend', { bubbles: true }));
        expect(told.at(-1)).toEqual({ before: false, after: false });
    });

    it('says nothing any more once it is stopped', async () => {
        const { scroller, add } = train(4);
        const told = watch();
        stop();
        const before = told.length;
        add();
        scroller.dispatchEvent(new Event('scroll'));
        scroller.dispatchEvent(new Event('animationend', { bubbles: true }));
        await changed();
        expect(told).toHaveLength(before);
    });
});

describe('showInRow', () => {
    const reach = (left: number) => {
        const { scroller } = train(4);
        const figure = scroller.querySelectorAll('i')[2].appendChild(document.createElement('button'));
        vi.spyOn(scroller, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 390, 467));
        vi.spyOn(figure, 'getBoundingClientRect').mockReturnValue(new DOMRect(left, 0, 104, 200));
        showInRow(figure, scroller, false);
        return scroller.scrollLeft;
    };

    it('brings the whole wagon of a figure that is cut at either edge', () => {
        const middle = 20 + 264 * 2 + 132 - 195;
        expect([reach(364), reach(-50)]).toEqual([middle, middle]);
    });

    it('stays where it is when all of the figure shows', () => {
        expect(reach(140)).toBe(0);
    });
});
