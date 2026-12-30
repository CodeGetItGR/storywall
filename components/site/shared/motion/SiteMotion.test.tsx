import { act, cleanup, render, screen } from '@testing-library/react';
import type { ComponentProps, ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Appear } from '@/components/site/shared/motion/Appear';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { SiteMove } from '@/lib/site/motion/types';
import { LandingMotionProvider, useLandingMotion } from '@/providers/LandingMotionProvider';

const state = vi.hoisted(() => ({ reduce: false }));

// Shows what framer-motion was asked to play, without playing it.
vi.mock('framer-motion', async (importOriginal) => {
    const actual = await importOriginal<typeof import('framer-motion')>();
    const Probe = ({ animate, transition, initial, ...props }: ComponentProps<'div'> & Record<string, unknown>) => (
        <div data-animate={JSON.stringify(animate)} data-initial={String(initial)} data-transition={JSON.stringify(transition)} {...props} />
    );
    return { ...actual, motion: { div: Probe, span: Probe, li: Probe }, useReducedMotion: () => state.reduce };
});

type Seen = { callback: IntersectionObserverCallback; threshold: number };
let observers: Map<Element, Seen>;

class FakeObserver {
    constructor(
        private callback: IntersectionObserverCallback,
        private options: IntersectionObserverInit = {},
    ) {}
    observe(element: Element) {
        observers.set(element, { callback: this.callback, threshold: Number(this.options.threshold ?? 0) });
    }
    unobserve(element: Element) {
        observers.delete(element);
    }
    disconnect() {
        for (const [element, seen] of observers) if (seen.callback === this.callback) observers.delete(element);
    }
}

// Scrolls `ratio` of the element on screen, as the browser would report it.
function show(element: Element, ratio: number) {
    const seen = observers.get(element);
    if (!seen) return;
    act(() =>
        seen.callback(
            [{ target: element, isIntersecting: ratio > 0, intersectionRatio: ratio } as unknown as IntersectionObserverEntry],
            {} as IntersectionObserver,
        ),
    );
}

const RISE: SiteMove = {
    initial: { opacity: 0, transform: 'translateY(20px)' },
    animate: { opacity: 1, transform: 'none' },
    transition: { duration: 0.7 },
};
const FLOAT: SiteMove = { animate: { transform: ['translateY(0%)', 'translateY(-3%)', 'translateY(0%)'] }, transition: { duration: 6 } };

const FINISHED = JSON.stringify({ opacity: 1, transform: 'none' });
const WAITING = JSON.stringify({ opacity: 0, transform: 'translateY(20px)' });
const REST = JSON.stringify({ transform: 'translateY(0%)' });

function PauseButton() {
    return <button onClick={useLandingMotion().toggle}>pause</button>;
}

function mount(children: ReactNode) {
    return render(
        <LandingMotionProvider>
            <PauseButton />
            {children}
        </LandingMotionProvider>,
    );
}

const played = (id: string) => screen.getByTestId(id).dataset.animate;
const transition = (id: string) => JSON.parse(screen.getByTestId(id).dataset.transition ?? '{}');

beforeEach(() => {
    state.reduce = false;
    observers = new Map();
    window.sessionStorage.clear();
    vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('Appear', () => {
    const appear = (
        <Appear data-testid="a" move={RISE}>
            text
        </Appear>
    );

    it('is finished in the HTML the server sends', () => {
        const html = renderToString(<LandingMotionProvider>{appear}</LandingMotionProvider>);
        expect(html).toContain('data-initial="false"');
        expect(html).not.toContain('translateY(20px)');
    });

    it('waits below the screen, then plays once when 15% shows', () => {
        mount(appear);
        const element = screen.getByTestId('a');
        show(element, 0);
        expect(played('a')).toBe(WAITING);
        show(element, 0.1);
        expect(played('a')).toBe(WAITING);
        show(element, 0.15);
        expect(played('a')).toBe(FINISHED);
        expect(transition('a')).toEqual({ duration: 0.7 });
        show(element, 0);
        expect(played('a')).toBe(FINISHED);
    });

    it('never hides what is already on screen', () => {
        mount(appear);
        show(screen.getByTestId('a'), 1);
        expect(played('a')).toBe(FINISHED);
    });

    it('is finished with reduced motion', () => {
        state.reduce = true;
        mount(appear);
        show(screen.getByTestId('a'), 0);
        expect(played('a')).toBe(FINISHED);
    });

    it('is finished at once when the visitor pauses the page', () => {
        mount(appear);
        show(screen.getByTestId('a'), 0);
        act(() => screen.getByText('pause').click());
        expect(played('a')).toBe(FINISHED);
        expect(transition('a')).toEqual({ duration: 0 });
    });
});

describe('Loop', () => {
    const loop = <Loop data-testid="l" move={FLOAT} />;

    it('repeats only while it is on screen', () => {
        mount(loop);
        const element = screen.getByTestId('l');
        expect(played('l')).toBe(REST);
        show(element, 0.5);
        expect(played('l')).toBe(JSON.stringify(FLOAT.animate));
        expect(transition('l')).toMatchObject({ duration: 6 });
        show(element, 0);
        expect(played('l')).toBe(REST);
        expect(transition('l')).toEqual({ duration: 0 });
    });

    it('stands still with reduced motion', () => {
        state.reduce = true;
        mount(loop);
        show(screen.getByTestId('l'), 1);
        expect(played('l')).toBe(REST);
    });

    it('stops when the visitor pauses the page', () => {
        mount(loop);
        show(screen.getByTestId('l'), 1);
        act(() => screen.getByText('pause').click());
        expect(played('l')).toBe(REST);
    });
});

describe('SiteMotion', () => {
    it('starts and stops its loops together, by its own place on screen', () => {
        mount(
            <SiteMotion data-testid="scene">
                <Loop data-testid="one" move={FLOAT} />
                <Loop data-testid="two" move={FLOAT} />
            </SiteMotion>,
        );
        expect(observers.has(screen.getByTestId('one'))).toBe(false);
        show(screen.getByTestId('scene'), 0.2);
        expect(played('one')).toBe(JSON.stringify(FLOAT.animate));
        expect(played('two')).toBe(JSON.stringify(FLOAT.animate));
        show(screen.getByTestId('scene'), 0);
        expect(played('one')).toBe(REST);
    });
});
