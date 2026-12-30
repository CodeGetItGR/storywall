import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SceneArt } from '@/components/site/home/SceneArt';
import { SceneScreen } from '@/components/site/home/SceneScreen';

let watched: Map<Element, IntersectionObserverCallback>;

class FakeObserver {
    constructor(private callback: IntersectionObserverCallback) {}
    observe(element: Element) {
        watched.set(element, this.callback);
    }
    disconnect() {
        for (const [element, callback] of watched) if (callback === this.callback) watched.delete(element);
    }
}

const report = (element: Element, isIntersecting: boolean) =>
    act(() => watched.get(element)!([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver));

beforeEach(() => {
    watched = new Map();
    vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const SCREEN = { src: '/site/screens/feed-bar-el.webp', width: 1170, height: 300 };

describe.each([
    ['SceneArt', <SceneArt art="feed-heart" key="art" />, <SceneArt eager art="feed-heart" key="art" />],
    ['SceneScreen', <SceneScreen key="screen" screen={SCREEN} />, <SceneScreen eager key="screen" screen={SCREEN} />],
])('%s', (_name, lazy, eager) => {
    it('is a background that screen readers skip, never an image without a name', () => {
        const { container } = render(<section>{lazy}</section>);
        expect(container.querySelector('img')).toBeNull();
        expect(container.querySelector('[aria-hidden=true]')).toHaveStyle({ aspectRatio: lazy.type === SceneArt ? '246/223' : '1170/300' });
    });

    it('loads when its section comes near the screen, and stays', () => {
        const { container } = render(<section>{lazy}</section>);
        const section = container.querySelector('section')!;
        const picture = container.querySelector('[aria-hidden=true]')!;
        report(section, false);
        expect(picture).not.toHaveAttribute('data-loaded');
        report(section, true);
        expect(picture).toHaveAttribute('data-loaded');
        expect(watched.size).toBe(0);
    });

    it('loads at once on the first screen', () => {
        const { container } = render(eager);
        expect(container.querySelector('[aria-hidden=true]')).toHaveAttribute('data-loaded');
        expect(watched.size).toBe(0);
    });
});
