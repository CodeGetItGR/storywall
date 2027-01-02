import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useGraduateCards } from '@/hooks/useGraduateCards';

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;

function Track({ count }: { count: number }) {
    const { trackRef, inView } = useGraduateCards(count);
    return (
        <>
            <div ref={trackRef}>
                {Array.from({ length: count }, (_, index) => (
                    <div key={index} data-card={index} />
                ))}
            </div>
            <p data-testid="in-view">{[...inView].join(',')}</p>
        </>
    );
}

const shown = () => document.querySelector('[data-testid="in-view"]')?.textContent;
const card = (index: number) => document.querySelector(`[data-card="${index}"]`) as Element;

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('useGraduateCards', () => {
    it('starts on the first card, and works without IntersectionObserver (tests, old browsers)', () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        render(<Track count={3} />);
        expect(shown()).toBe('0');
    });

    it('follows the cards mostly in view, keeping the last ones while none is', () => {
        let report: Callback = () => {};
        const observe = vi.fn();
        const disconnect = vi.fn();
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(callback: Callback) {
                    report = callback;
                }
                observe = observe;
                disconnect = disconnect;
            },
        );
        const { unmount } = render(<Track count={3} />);
        expect(observe).toHaveBeenCalledTimes(3);

        act(() => report([{ target: card(0), intersectionRatio: 0.2 }, { target: card(1), intersectionRatio: 1 }]));
        expect(shown()).toBe('1');
        // Two cards side by side on a wide screen.
        act(() => report([{ target: card(2), intersectionRatio: 0.9 }]));
        expect(shown()).toBe('1,2');
        // Mid-swipe, no card is mostly in view.
        act(() => report([{ target: card(1), intersectionRatio: 0.3 }, { target: card(2), intersectionRatio: 0.4 }]));
        expect(shown()).toBe('1,2');

        unmount();
        expect(disconnect).toHaveBeenCalled();
    });

    it('watches nothing for one card', () => {
        const observe = vi.fn();
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                observe = observe;
                disconnect = vi.fn();
            },
        );
        render(<Track count={1} />);
        expect(observe).not.toHaveBeenCalled();
    });
});
