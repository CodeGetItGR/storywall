// The element that scrolls `element`: its nearest ancestor that scrolls, or the page itself.
export function closestScrollContainer(element: HTMLElement | null): HTMLElement {
    for (let node = element?.parentElement ?? null; node; node = node.parentElement) {
        const { overflowY } = getComputedStyle(node);
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node;
    }
    return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

// How far down the app's scroll area, or the page itself, is.
export function appScrollTop(): number {
    return document.querySelector('main')?.scrollTop || window.scrollY;
}

// Straight to a place in the app's scroll area and on the page itself (only one of them scrolls), with no movement.
export function scrollAppTo(top: number): void {
    const main = document.querySelector('main');
    if (main) main.scrollTop = top;
    window.scrollTo({ top, behavior: 'instant' });
}

// Back to a place the page may not be tall enough for yet, as a picture can add its height a few frames after it is
// drawn: tried again for a moment, until it is reached or the host scrolls. Returns what stops it.
export function restoreAppScroll(top: number): () => void {
    const HOST_SCROLLS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const until = performance.now() + 1000;
    let frame = 0;
    const stop = () => {
        cancelAnimationFrame(frame);
        HOST_SCROLLS.forEach((type) => window.removeEventListener(type, stop, true));
    };
    const attempt = () => {
        scrollAppTo(top);
        if (appScrollTop() >= top - 1 || performance.now() > until) stop();
        else frame = requestAnimationFrame(attempt);
    };
    HOST_SCROLLS.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
    attempt();
    return stop;
}

// Back to the top of the app's scroll area (the app shell's <main>) and of the page itself.
export function scrollAppToTop(): void {
    const main = document.querySelector('main');
    if (main) main.scrollTop = 0;
    window.scrollTo({ top: 0 });
}
