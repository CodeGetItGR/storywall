import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readyBoxes, toggleBox } from '@/lib/designs/runtime/box';
import { throwStars } from '@/lib/designs/runtime/stars';

vi.mock('@/lib/designs/runtime/stars', () => ({ throwStars: vi.fn() }));

let root: HTMLElement;
beforeEach(() => {
    vi.mocked(throwStars).mockClear();
    root = document.createElement('div');
    document.body.replaceChildren(root);
});

const box = (id: string, more = '') => `<button id="${id}" class="dz_box" ${more}></button>`;
const inside = (id: string, holds = '') => `<div id="${id}" class="dz_box-inside">${holds}</div>`;
const item = (holds: string) => `<div class="dz_item">${holds}</div>`;
const section = (holds: string) => `<section data-dz-section="gift">${holds}</section>`;
const page = (...sections: string[]) => {
    root.innerHTML = sections.map(section).join('');
    readyBoxes(root, false);
};
const get = (id: string) => document.getElementById(id)!;
const tap = (id: string, still = false) => toggleBox(get(id), still);
const open = () => [...root.querySelectorAll('[data-open]')].map(({ id }) => id);

describe('a box', () => {
    it('opens on a tap and closes on the next, and says so', () => {
        page(box('gift') + inside('details'));
        expect(open()).toEqual([]);
        expect(get('gift').getAttribute('aria-expanded')).toBe('false');
        tap('gift');
        expect(open()).toEqual(['gift', 'details']);
        expect(get('gift').getAttribute('aria-expanded')).toBe('true');
        tap('gift');
        expect(open()).toEqual([]);
        expect(get('gift').getAttribute('aria-expanded')).toBe('false');
    });

    it('opens what stands in its own item before what the section has', () => {
        page(item(box('one') + inside('first')) + item(box('two')) + inside('shared'));
        tap('one');
        expect(open()).toEqual(['one', 'first']);
        tap('two');
        expect(open()).toEqual(['one', 'first', 'two', 'shared']);
    });

    it('outside the list opens nothing of an item', () => {
        page(box('all') + inside('people', item(box('one') + inside('first'))));
        tap('all');
        expect(open()).toEqual(['all', 'people']);
        tap('one');
        expect(open()).toEqual(['all', 'people', 'one', 'first']);
    });

    it('leaves the other sections alone', () => {
        page(box('gift') + inside('details'), box('question') + inside('answer'));
        tap('question');
        expect(open()).toEqual(['question', 'answer']);
    });

    it('that shares its inside with another opens and closes for both', () => {
        page(box('gift') + inside('details', box('close')));
        tap('gift');
        expect(open()).toEqual(['gift', 'details', 'close']);
        tap('close');
        expect(open()).toEqual([]);
        expect(get('gift').getAttribute('aria-expanded')).toBe('false');
    });

    // Closed, the inside is gone, and a browser would put the focus back at the top of the page.
    it('gets the keyboard’s focus back when it is closed from inside', () => {
        page(box('all') + inside('people', item(box('one') + inside('first', box('close')))) + '<i id="other" tabindex="0"></i>');
        for (const id of ['all', 'one']) tap(id);
        get('close').focus();
        tap('close');
        expect(open()).toEqual(['all', 'people']);
        expect(document.activeElement).toBe(get('one'));
        tap('all');
        expect(document.activeElement).toBe(get('all'));
        // What stands elsewhere keeps it, and so does whatever has it when a box opens.
        get('other').focus();
        for (const id of ['all', 'one', 'one', 'all']) tap(id);
        expect(document.activeElement).toBe(get('other'));
    });

    it('opens all there is for it', () => {
        page(box('gift') + inside('details') + inside('thanks'));
        tap('gift');
        expect(open()).toEqual(['gift', 'details', 'thanks']);
        expect(get('gift').getAttribute('aria-controls')).toBe('details thanks');
    });

    it('throws its stars when it opens, not when it closes, and none with movement off', () => {
        page(box('gift', 'data-burst="stars"') + inside('details'), box('plain') + inside('more'));
        tap('plain');
        expect(throwStars).not.toHaveBeenCalled();
        tap('gift');
        tap('gift');
        expect(throwStars).toHaveBeenCalledExactlyOnceWith(get('gift'));
        tap('gift', true);
        expect(open()).toContain('details');
        expect(throwStars).toHaveBeenCalledOnce();
    });
});

describe('getting the boxes ready', () => {
    it('gives each inside a name of its own for its box to say', () => {
        root.innerHTML = section(item(box('one') + inside('')) + item(box('two') + inside('')) + box('all') + inside('kept'));
        readyBoxes(root, false);
        const said = ['one', 'two', 'all'].map((id) => get(id).getAttribute('aria-controls')!);
        expect(new Set(said).size).toBe(3);
        expect(said[2]).toBe('kept');
        expect(get(said[0])).toBe(get('one').nextElementSibling);
        readyBoxes(root, false);
        expect(get('one').getAttribute('aria-controls')).toBe(said[0]);
    });

    // An id of the design's own comes again with every item, and finds only the first. Its styles may go by it, so it stays.
    it('never says the name of what another box opens', () => {
        page(item(box('one') + inside('more')) + item(box('two') + inside('more')));
        expect(get('one').getAttribute('aria-controls')).toBe('more');
        expect(get('two').hasAttribute('aria-controls')).toBe(false);
        expect(root.querySelectorAll('#more')).toHaveLength(2);
        tap('two');
        expect(open()).toEqual(['two', 'more']);
        // Somebody new in front has the name now.
        root.querySelector('section')!.insertAdjacentHTML('afterbegin', item(box('new') + inside('more')));
        readyBoxes(root, false);
        expect(['new', 'one', 'two'].map((id) => get(id).getAttribute('aria-controls'))).toEqual(['more', null, null]);
    });

    it('leaves open what is open, also for what comes later', () => {
        page(box('gift') + inside('details'));
        tap('gift');
        get('details').outerHTML = inside('anew');
        get('gift').insertAdjacentHTML('afterend', box('close'));
        readyBoxes(root, false);
        expect(open()).toEqual(['gift', 'close', 'anew']);
        expect(get('close').getAttribute('aria-expanded')).toBe('true');
    });

    it('opens every one while the host edits, and closes them after', () => {
        page(box('gift') + inside('details', '<i id="typed" tabindex="0"></i>'), item(box('one') + inside('first')));
        const stop = readyBoxes(root, true);
        get('typed').focus();
        expect(open()).toEqual(['gift', 'details', 'one', 'first']);
        expect(get('one').getAttribute('aria-expanded')).toBe('true');
        stop();
        expect(open()).toEqual([]);
        expect(get('one').getAttribute('aria-expanded')).toBe('false');
        // Somebody added stops and starts them again, while the host types.
        expect(document.activeElement).toBe(get('typed'));
    });

    // A design may bring what opens in with a movement, and nothing moves by itself while the host edits.
    it('has them open at once then, and leaves alone what always moves', () => {
        page(box('gift') + inside('details'));
        const movement = (endTime: number) => ({ finish: vi.fn(), effect: { getComputedTiming: () => ({ endTime }) } });
        const [pop, nod] = [movement(600), movement(Infinity)];
        get('details').getAnimations = () => [pop, nod] as unknown as Animation[];
        readyBoxes(root, false);
        expect(pop.finish).not.toHaveBeenCalled();
        readyBoxes(root, true);
        expect(pop.finish).toHaveBeenCalledOnce();
        expect(nod.finish).not.toHaveBeenCalled();
    });

    it('leaves alone a box with nothing to open', () => {
        page(box('gift'));
        tap('gift');
        expect(open()).toEqual([]);
        expect(get('gift').hasAttribute('aria-expanded')).toBe(false);
    });
});
