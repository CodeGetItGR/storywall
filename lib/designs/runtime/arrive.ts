import { ends } from '@/lib/designs/runtime/play';
import { throwStars } from '@/lib/designs/runtime/stars';
import { appearNow } from '@/lib/designs/runtime/watch';

// A wish that was just sent (data-new): it comes into view, the design's styles bring it to its place, and the mark goes
// when the last of its movements has ended. With movement off it is simply there.
export async function arrive(element: HTMLElement, still: boolean): Promise<void> {
    // With the mark on, its movement already has it somewhere else, and the page would go there.
    element.removeAttribute('data-new');
    element.scrollIntoView?.({ block: 'center', inline: 'center', behavior: still ? 'instant' : 'smooth' });
    if (still) return;
    // It comes in its own way, not also as the others did when they were first seen.
    appearNow(element, [element, ...element.querySelectorAll<HTMLElement>('[data-appear]')]);
    element.dataset.new = '';
    const movements = (element.getAnimations?.({ subtree: true }) ?? []).filter(ends);
    // One that is stopped halfway (the element leaves the page) rejects, and counts as ended.
    await Promise.allSettled(movements.map(({ finished }) => finished));
    delete element.dataset.new;
    if (element.dataset.burst === 'stars' && element.isConnected) throwStars(element);
}
