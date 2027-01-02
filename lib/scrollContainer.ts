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

function appScrollHeight(): number {
    return Math.max(document.querySelector('main')?.scrollHeight ?? 0, document.documentElement.scrollHeight);
}

// So many frames without a change of height, and the page is taken to be all there.
const SETTLED_FRAMES = 15;

// Back to a place on a page that is still being drawn, as a picture can add its height a few frames later: the page is
// too short for the place, or moves away from it. Tried for a moment, until the page settles there or the host scrolls.
// Returns what stops it.
export function restoreAppScroll(top: number): () => void {
    const HOST_SCROLLS = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    const until = performance.now() + 1000;
    let frame = 0;
    let height = 0;
    let settled = 0;
    const stop = () => {
        cancelAnimationFrame(frame);
        HOST_SCROLLS.forEach((type) => window.removeEventListener(type, stop, true));
    };
    const attempt = () => {
        scrollAppTo(top);
        settled = appScrollHeight() === height ? settled + 1 : 0;
        height = appScrollHeight();
        const there = appScrollTop() >= top - 1 && settled >= SETTLED_FRAMES;
        if (there || performance.now() > until) stop();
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
