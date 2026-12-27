import { play } from '@/lib/designs/runtime/play';

// Every hundredth, because a fifth of the screen can be a small part of something much larger than the screen.
const STEPS = Array.from({ length: 101 }, (_, step) => step / 100);
const APPEARS_AT = 0.2;
const SEEN_AT = 0.8;
// The figures of one section start a little apart from each other, never in step.
const MAX_WAIT_MS = 500;

// Figures that have played by themselves: they don't again when the page is watched anew.
const played = new WeakSet<Element>();

// How much of it is on screen, out of the most that could be: one taller or wider than the screen never shows whole.
const shownPart = ({ intersectionRatio, intersectionRect: shown, boundingClientRect: box, rootBounds: screen }: IntersectionObserverEntry) => {
    const most = screen ? Math.min(box.width, screen.width) * Math.min(box.height, screen.height) : 0;
    return most > 0 ? (shown.width * shown.height) / most : intersectionRatio;
};

// Everything that starts by itself in a design: what appears, what plays once when it is seen, and what rests while
// its section is off screen. Returns the way to stop.
export function watchDesign(root: HTMLElement): () => void {
    const timers = new Set<ReturnType<typeof setTimeout>>();

    const appearing = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (shownPart(entry) < APPEARS_AT) continue;
                appearing.unobserve(entry.target);
                (entry.target as HTMLElement).dataset.seen = '';
            }
        },
        { threshold: STEPS },
    );
    const playing = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (shownPart(entry) < SEEN_AT) continue;
                const element = entry.target as HTMLElement;
                playing.unobserve(element);
                played.add(element);
                const timer = setTimeout(() => {
                    timers.delete(timer);
                    void play(element, element.dataset.onSeen ?? '');
                }, Math.random() * MAX_WAIT_MS);
                timers.add(timer);
            }
        },
        { threshold: STEPS },
    );
    const resting = new IntersectionObserver((entries) => {
        for (const entry of entries) (entry.target as HTMLElement).toggleAttribute('data-away', !entry.isIntersecting);
    });

    root.querySelectorAll('[data-appear]').forEach((element) => appearing.observe(element));
    root.querySelectorAll('[data-on-seen]').forEach((element) => {
        if (!played.has(element)) playing.observe(element);
    });
    root.querySelectorAll('[data-dz-section]').forEach((element) => resting.observe(element));
    // From here on what hasn't appeared is hidden (design.css). Before this line runs, or without scripts, all shows.
    root.dataset.live = '';

    return () => {
        [appearing, playing, resting].forEach((observer) => observer.disconnect());
        timers.forEach(clearTimeout);
        delete root.dataset.live;
        // Nobody would wake a section that rests now.
        root.querySelectorAll('[data-away]').forEach((element) => element.removeAttribute('data-away'));
    };
}
