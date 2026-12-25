import { onTestFinished, vi } from 'vitest';

type Played = {
    element: Element;
    frames: Keyframe[];
    options: KeyframeAnimationOptions;
    finish: () => void;
    cancel: ReturnType<typeof vi.fn>;
};

// jsdom has no animations: lists each one started, in order, and lets a test finish it.
export function stubAnimations(): Played[] {
    const played: Played[] = [];
    Element.prototype.animate = function animate(this: Element, frames, options) {
        let finish = () => undefined as void;
        const finished = new Promise<void>((resolve) => {
            finish = resolve;
        });
        const cancel = vi.fn();
        played.push({ element: this, frames: frames as Keyframe[], options: options as KeyframeAnimationOptions, finish, cancel });
        return { finished, cancel } as unknown as Animation;
    };
    onTestFinished(() => {
        delete (Element.prototype as Partial<Element>).animate;
    });
    return played;
}
