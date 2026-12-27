import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { play } from '@/lib/designs/runtime/play';
import { watchDesign } from '@/lib/designs/runtime/watch';

vi.mock('@/lib/designs/runtime/play', () => ({ play: vi.fn(async () => {}) }));

// jsdom has no IntersectionObserver: a test says how much of an element is on screen.
let observers: FakeObserver[] = [];
class FakeObserver {
    watched = new Set<Element>();
    constructor(readonly tell: IntersectionObserverCallback) {
        observers.push(this);
    }
    observe = (element: Element) => void this.watched.add(element);
    unobserve = (element: Element) => void this.watched.delete(element);
    disconnect = () => this.watched.clear();
}

function show(element: Element, part: number, { height = 100, screen = 800 } = {}) {
    const entry = {
        target: element,
        isIntersecting: part > 0,
        intersectionRatio: part,
        intersectionRect: { height: part * height },
        rootBounds: { height: screen },
    };
    for (const observer of observers)
        if (observer.watched.has(element))
            observer.tell([entry as unknown as IntersectionObserverEntry], observer as unknown as IntersectionObserver);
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

it('counts a figure taller than the screen by how much of the screen it fills', () => {
    watchDesign(root);
    show(find('button'), 0.4, { height: 2000 });
    vi.advanceTimersByTime(600);
    expect(play).toHaveBeenCalledOnce();
});

it('rests a section that is off screen', () => {
    watchDesign(root);
    show(find('[data-dz-section]'), 0);
    expect(find('[data-dz-section]').hasAttribute('data-away')).toBe(true);
    show(find('[data-dz-section]'), 0.1);
    expect(find('[data-dz-section]').hasAttribute('data-away')).toBe(false);
});

it('doesn’t play a figure again when the page is watched anew, and stops what waits', () => {
    const stop = watchDesign(root);
    show(find('button'), 1);
    stop();
    vi.advanceTimersByTime(600);
    expect(play).not.toHaveBeenCalled();
    expect(root.dataset.live).toBeUndefined();
    watchDesign(root);
    show(find('button'), 1);
    vi.advanceTimersByTime(600);
    expect(play).not.toHaveBeenCalled();
});
