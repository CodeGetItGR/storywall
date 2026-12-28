import { play } from '@/lib/designs/runtime/play';
import { focusOnce } from '@/lib/focusOnce';

// The reply section's address on the page, for a link that also works before the scripts run.
export const REPLY_ID = 'dz_rsvp';
// By then the page has nearly come to the thanks.
const CELEBRATES_AFTER_MS = 500;

// The keyboard goes on from there, and a screen reader says it.
function goTo(element: HTMLElement, from: HTMLElement, block: ScrollLogicalPosition) {
    element.scrollIntoView({ block, behavior: from.closest('.dz_still') ? 'auto' : 'smooth' });
    focusOnce(element);
}

// Whether the guest is still at their reply: some of it is on screen, and nothing elsewhere on the page has the focus.
export function isAtReply(around: HTMLElement): boolean {
    const { top, bottom } = around.getBoundingClientRect();
    const focused = document.activeElement;
    return bottom >= 0 && top <= window.innerHeight && (!focused || focused.contains(around) || around.contains(focused));
}

// Takes a guest from a link to the reply of the same design, as a browser does for any link inside a page: it scrolls
// there, and whoever uses a keyboard goes on from there. False when the design has none.
export function goToReply(link: HTMLElement): boolean {
    const reply = link.closest('.dz_root')?.querySelector<HTMLElement>('[data-dz-section="rsvp"]');
    if (!reply) return false;
    goTo(reply, link, 'start');
    return true;
}

// Takes a guest to the thanks for the reply just sent. The form that was there is much taller, so they can be far above
// what is on screen, and the button that was tapped is gone with it. They come in at the bottom (design.css says how far
// from it), so what the design has over them is seen as well.
export function goToThanks(around: HTMLElement): void {
    const thanks = around.querySelector<HTMLElement>('.rsvp-thanks');
    if (thanks) goTo(thanks, thanks, 'end');
}

// After a guest's yes, what played by itself when the reply was first seen plays once more, such as a lion that tosses its
// hat. Not with movement off, and not while the host edits: the page isn't live then (watch.ts). Returns the way to stop,
// for a guest who leaves before that.
export function celebrate(around: HTMLElement): () => void {
    const timer = setTimeout(() => {
        const section = around.closest('.dz_frame:not(.dz_still) .dz_root[data-live] [data-dz-section]');
        section?.querySelectorAll<HTMLElement>('[data-on-seen]').forEach((element) => void play(element, element.dataset.onSeen ?? ''));
    }, CELEBRATES_AFTER_MS);
    return () => clearTimeout(timer);
}
