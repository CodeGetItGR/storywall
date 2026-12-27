import { play } from '@/lib/designs/runtime/play';

const STEPS = [0, 0.2, 0.4, 0.6, 0.8, 1];
const APPEARS_AT = 0.2;
const SEEN_AT = 0.8;
// The figures of one section start a little apart from each other, never in step.
const MAX_WAIT_MS = 500;

// Figures that have played by themselves: they don't again when the page is watched anew.
const played = new WeakSet<Element>();

// How much of it is on screen: of itself, or of the screen for one taller than that.
const shownPart = ({ intersectionRatio, intersectionRect, rootBounds }: IntersectionObserverEntry) =>
    Math.max(intersectionRatio, rootBounds && rootBounds.height > 0 ? intersectionRect.height / rootBounds.height : 0);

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
    };
}
