import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { play } from '@/lib/designs/runtime/play';
import { watchDesign } from '@/lib/designs/runtime/watch';

vi.mock('@/lib/designs/runtime/play', async (original) => ({ ...(await original<object>()), play: vi.fn(async () => {}) }));

// jsdom has no layout: a test says how large an element is and how much of its height is on screen. As in a browser,
// an observer only hears of it when a step it asked for is crossed.
const SCREEN = { width: 390, height: 664 };
type Size = { width?: number; height?: number };
let observers: FakeObserver[] = [];
class FakeObserver {
    watched = new Map<Element, number>();
    constructor(
        readonly tell: IntersectionObserverCallback,
        readonly options: IntersectionObserverInit = {},
    ) {
        observers.push(this);
    }
    observe = (element: Element) => void this.watched.set(element, -1);
    unobserve = (element: Element) => void this.watched.delete(element);
    disconnect = () => this.watched.clear();
    look(entry: IntersectionObserverEntry) {
        const before = this.watched.get(entry.target);
        const steps = [this.options.threshold ?? 0].flat();
        const step = entry.isIntersecting ? steps.filter((one) => one <= entry.intersectionRatio).length : 0;
        if (before === undefined || before === step) return;
        this.watched.set(entry.target, step);
        this.tell([entry], this as unknown as IntersectionObserver);
    }
}

function show(element: Element, part: number, { width = 100, height = 100 }: Size = {}) {
    const shown = { width: Math.min(width, SCREEN.width), height: part * height };
    const entry = {
        target: element,
        isIntersecting: part > 0,
        intersectionRatio: (shown.width * shown.height) / (width * height),
        intersectionRect: shown,
        boundingClientRect: { width, height },
        rootBounds: SCREEN,
    };
    for (const observer of observers) observer.look(entry as unknown as IntersectionObserverEntry);
}

// Scrolls slowly until so much of the element, or of the screen for one taller than that, has come into view.
function scrollUntil(element: Element, part: number, size: Size) {
    const height = size.height ?? 100;
    const end = part * Math.min(height, SCREEN.height);
    for (let shown = 0; shown < end; shown += 4) show(element, shown / height, size);
    show(element, end / height, size);
}

let root: HTMLElement;
const find = (selector: string) => root.querySelector<HTMLElement>(selector)!;

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    observers = [];
    root = document.createElement('div');
    root.innerHTML = '<div data-dz-section="parents"><h2 data-appear="pop"></h2><button data-on-seen="jump"></button></div>';
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.mocked(play).mockClear();
});

it('shows what appears once a fifth of it is on screen, and leaves it', () => {
    watchDesign(root);
    expect(root.dataset.live).toBe('');
    show(find('h2'), 0.1);
    expect(find('h2').dataset.seen).toBeUndefined();
    show(find('h2'), 0.2);
    show(find('h2'), 0);
    expect(find('h2').dataset.seen).toBe('');
});

it('plays a figure once, when nearly all of it is on screen', () => {
    watchDesign(root);
    show(find('button'), 0.6);
    vi.advanceTimersByTime(600);
    expect(play).not.toHaveBeenCalled();
    show(find('button'), 0.8);
    show(find('button'), 1);
    vi.advanceTimersByTime(600);
    expect(play).toHaveBeenCalledExactlyOnceWith(find('button'), 'jump');
});

it.each([
    ['taller', { height: 870 }],
    ['much taller', { height: 1200 }],
    ['many times taller', { height: 2500 }],
    ['wider', { width: 500, height: 200 }],
])('counts a figure %s than the screen by how much of the screen it fills', (_, size) => {
    watchDesign(root);
    scrollUntil(find('button'), 0.75, size);
    vi.advanceTimersByTime(600);
    expect(play).not.toHaveBeenCalled();
    scrollUntil(find('button'), 1, size);
    vi.advanceTimersByTime(600);
    expect(play).toHaveBeenCalledOnce();
});

it.each([
    ['a long list', { width: 390, height: 4000 }],
    ['a wide strip', { width: 2000, height: 90 }],
])('shows %s that is more than five screens', (_, size) => {
    watchDesign(root);
    scrollUntil(find('h2'), 0.15, size);
    expect(find('h2').dataset.seen).toBeUndefined();
    scrollUntil(find('h2'), 1, size);
    expect(find('h2').dataset.seen).toBe('');
});

it('rests a section that is off screen', () => {
    watchDesign(root);
    show(find('[data-dz-section]'), 0);
    expect(find('[data-dz-section]').hasAttribute('data-away')).toBe(true);
    show(find('[data-dz-section]'), 0.1);
    expect(find('[data-dz-section]').hasAttribute('data-away')).toBe(false);
});

it('doesn’t play a figure again when the page is watched anew', () => {
    const stop = watchDesign(root);
    show(find('button'), 1);
    vi.advanceTimersByTime(600);
    stop();
    expect(root.dataset.live).toBeUndefined();
    watchDesign(root);
    show(find('button'), 1);
    vi.advanceTimersByTime(600);
    expect(play).toHaveBeenCalledOnce();
});

// One more person or section arrives in the half second a figure on screen waits.
it('plays a figure that still waited when the page is watched anew', () => {
    const stop = watchDesign(root);
    show(find('button'), 1);
    stop();
    vi.advanceTimersByTime(600);
    expect(play).not.toHaveBeenCalled();
    watchDesign(root);
    show(find('button'), 1);
    vi.advanceTimersByTime(600);
    expect(play).toHaveBeenCalledOnce();
});

it('only rests what is off screen while the host edits', () => {
    const stop = watchDesign(root, { isEditing: true });
    expect(root.dataset.live).toBeUndefined();
    show(find('h2'), 1);
    show(find('button'), 1);
    show(find('[data-dz-section]'), 0);
    vi.advanceTimersByTime(600);
    expect(find('h2').dataset.seen).toBeUndefined();
    expect(play).not.toHaveBeenCalled();
    expect(find('[data-dz-section]').hasAttribute('data-away')).toBe(true);
    stop();
    expect(find('[data-dz-section]').hasAttribute('data-away')).toBe(false);
});

it('starts nothing with movement off, and says that the scripts run', () => {
    const stop = watchDesign(root, { isStill: true });
    expect(observers).toHaveLength(0);
    expect(root.dataset.live).toBe('');
    stop();
    expect(root.dataset.live).toBeUndefined();
    watchDesign(root, { isStill: true, isEditing: true });
    expect(root.dataset.live).toBeUndefined();
});

// jsdom has no layout and no movements either, so both are made up here.
it('keeps what a page from the server already shows, and touches no other movement', () => {
    const at = (selector: string, left: number) => {
        find(selector).getBoundingClientRect = () => ({ top: 10, bottom: 110, left, right: left + 100 }) as DOMRect;
    };
    root.innerHTML = '<h2 data-appear="pop"></h2><p data-appear="pop"></p><b data-appear="pop"></b>';
    at('h2', 10);
    at('p', window.innerWidth + 10);
    at('b', -110);
    const movement = () => ({ finish: vi.fn(), effect: { getComputedTiming: () => ({ endTime: 600 }) } });
    const [running, entrance] = [movement(), movement()];
    root.getAnimations = () => (find('h2').dataset.seen === undefined ? [running] : [running, entrance]) as unknown as Animation[];
    watchDesign(root, { isShown: true });
    expect([...root.children].map((element) => (element as HTMLElement).dataset.seen)).toEqual(['', undefined, undefined]);
    expect(entrance.finish).toHaveBeenCalledOnce();
    expect(running.finish).not.toHaveBeenCalled();
});

it('leaves no section resting when it stops', () => {
    const stop = watchDesign(root);
    show(find('[data-dz-section]'), 0);
    stop();
    expect(find('[data-dz-section]').hasAttribute('data-away')).toBe(false);
});
