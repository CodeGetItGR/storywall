// How an opening moves: a list of moves of its named parts (data-part), then a fade of the whole of it. The browser's own
// animations play it, so it stays smooth while the page underneath loads.

export type Move = { part: string; frames: Keyframe[]; duration: number; delay: number; easing: string };
export type Timeline = {
    moves: Move[];
    // The last thing: the opening fades into the page. A duration of 0 takes it away at once, with no fade on the whole of it.
    fade: { delay: number; duration: number };
};

export const EASE_OUT = 'cubic-bezier(.23,1,.32,1)';
export const EASE_MOVE = 'cubic-bezier(.65,0,.2,1)';

// Every opening starts with these: the hint leaves and the seal is pressed.
export const START_MOVES: Move[] = [
    { part: 'hint', frames: [{ opacity: 1 }, { opacity: 0 }], duration: 220, delay: 0, easing: 'ease-out' },
    {
        part: 'seal',
        frames: [{ transform: 'scale(1)' }, { transform: 'scale(.93)' }, { transform: 'scale(1)' }],
        duration: 300,
        delay: 0,
        easing: 'ease-in-out',
    },
];

function animate(root: HTMLElement, { moves, fade }: Timeline): { parts: Animation[]; last: Animation } {
    const parts = moves.flatMap(({ part, frames, duration, delay, easing }) =>
        Array.from(root.querySelectorAll<HTMLElement>(`[data-part~="${part}"]`)).map((element) =>
            element.animate(frames, { duration, delay, easing, fill: 'forwards' }),
        ),
    );
    const last = root.animate(fade.duration > 0 ? [{ opacity: 1 }, { opacity: 0 }] : [], { ...fade, easing: 'ease-out', fill: 'forwards' });
    return { parts, last };
}

// Plays it and says when it has ended; at once in a browser that can't. Returns how to stop it.
export function playTimeline(root: HTMLElement, timeline: Timeline, onEnd: () => void): () => void {
    if (typeof root.animate !== 'function') {
        onEnd();
        return () => undefined;
    }
    const { parts, last } = animate(root, timeline);
    let stopped = false;
    last.finished.then(
        () => !stopped && onEnd(),
        () => undefined,
    );
    return () => {
        stopped = true;
        [...parts, last].forEach((animation) => animation.cancel());
    };
}

// One moment of it, held as plain styles (the visual check would run a paused animation to its end) and without the last
// fade, so a late moment shows how it ends.
export function holdTimeline(root: HTMLElement, timeline: Timeline, at: number): void {
    if (typeof root.animate !== 'function') return;
    const { parts, last } = animate(root, timeline);
    last.cancel();
    parts.forEach((animation) => {
        animation.pause();
        animation.currentTime = at;
    });
    parts.forEach((animation) => animation.commitStyles());
    parts.forEach((animation) => animation.cancel());
}

// Fades an opening out and says once that it is gone. Opacity on the whole of it takes the blur from anything frosted
// inside at once, so an opening with such a part marks what it draws (data-fades) and each is faded by itself, from where
// it is: one of them can still be on its way in.
export function fadeAway(element: HTMLElement | null, duration: number, onEnd: () => void): void {
    if (typeof element?.animate !== 'function') {
        onEnd();
        return;
    }
    const marked = Array.from(element.querySelectorAll<HTMLElement>('[data-fades]'));
    const fades = (marked.length > 0 ? marked : [element]).map((part) => {
        const from = part === element ? 1 : getComputedStyle(part).opacity;
        return part.animate([{ opacity: from }, { opacity: 0 }], { duration, easing: 'ease-out', fill: 'forwards' }).finished;
    });
    Promise.allSettled(fades).then(() => onEnd());
}
