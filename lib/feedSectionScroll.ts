// How long the page above a section can still grow after the jump: pictures and texts that arrive late.
const FOLLOW_MS = 4000;

// The person takes over: the page stops moving by itself.
const TAKEOVER_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

// The section's place in the page itself: scrolling and its entrance animation don't change it.
function pageTop(section: HTMLElement): number {
    let top = 0;
    for (let node: Element | null = section; node instanceof HTMLElement; node = node.offsetParent) top += node.offsetTop;
    return top;
}

// Scrolls to a section and stays with it while the page above it grows. Returns how to stop, or null when the section
// isn't drawn yet.
export function scrollToFeedSection(id: string): (() => void) | null {
    const section = document.querySelector<HTMLElement>(`[data-section-id="${CSS.escape(id)}"]`);
    if (!section) return null;

    const scroll = () => section.scrollIntoView({ block: 'start', behavior: 'smooth' });
    const until = performance.now() + FOLLOW_MS;
    let top = pageTop(section);
    let frame = 0;

    const stop = () => {
        cancelAnimationFrame(frame);
        TAKEOVER_EVENTS.forEach((type) => window.removeEventListener(type, stop));
    };
    const follow = () => {
        if (performance.now() > until) {
            stop();
            return;
        }
        const now = pageTop(section);
        if (now !== top) {
            top = now;
            scroll();
        }
        frame = requestAnimationFrame(follow);
    };

    TAKEOVER_EVENTS.forEach((type) => window.addEventListener(type, stop, { passive: true }));
    scroll();
    frame = requestAnimationFrame(follow);
    return stop;
}
