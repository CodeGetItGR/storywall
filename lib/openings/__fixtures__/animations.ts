import { onTestFinished, vi } from 'vitest';

type Mock = ReturnType<typeof vi.fn>;

type Played = {
    element: Element;
    frames: Keyframe[];
    options: KeyframeAnimationOptions;
    finished: Promise<void>;
    finish: () => void;
    cancel: Mock;
    pause: Mock;
    commitStyles: Mock;
    currentTime: number | null;
};

// jsdom has no animations: lists each one started, in order, and lets a test finish it. As in a browser, cancelling one
// that hasn't finished rejects `finished`, which isn't an error by itself when nobody listens to it.
export function stubAnimations(): Played[] {
    const played: Played[] = [];
    Element.prototype.animate = function animate(this: Element, frames, options) {
        const { promise: finished, resolve, reject } = Promise.withResolvers<void>();
        finished.catch(() => undefined);
        const animation: Played = {
            element: this,
            frames: frames as Keyframe[],
            options: options as KeyframeAnimationOptions,
            finished,
            finish: () => resolve(),
            cancel: vi.fn(() => reject(new DOMException('', 'AbortError'))),
            pause: vi.fn(),
            commitStyles: vi.fn(),
            currentTime: null,
        };
        played.push(animation);
        return animation as unknown as Animation;
    };
    onTestFinished(() => {
        delete (Element.prototype as Partial<Element>).animate;
    });
    return played;
}
