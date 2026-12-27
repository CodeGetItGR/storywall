import { throwStars } from '@/lib/designs/runtime/stars';

export const ends = (animation: Animation) => animation.effect?.getComputedTiming().endTime !== Infinity;

// Plays one of the design's movements: the mark goes on, the design's styles start whatever they want, and the mark
// goes when the last of it has ended. A movement that never ends (an ear that always nods) isn't waited for.
export async function play(element: HTMLElement, name: string): Promise<void> {
    if (element.dataset.play !== undefined) return;
    // With :has() a mark can also move something elsewhere in its section.
    const scope = element.closest('[data-dz-section]') ?? element;
    const before = new Set(scope.getAnimations({ subtree: true }));
    element.dataset.play = name;
    // Asking for the animations also makes the browser apply the new styles, so the new ones are in the list.
    const started = scope.getAnimations({ subtree: true }).filter((animation) => !before.has(animation) && ends(animation));
    // A box throws its own, when it opens (box.ts).
    if (element.dataset.burst === 'stars' && !element.matches('.dz_box')) throwStars(element);
    // One that is stopped halfway (the element leaves the page) rejects, and counts as ended.
    await Promise.allSettled(started.map((animation) => animation.finished));
    delete element.dataset.play;
}
