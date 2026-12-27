// The reply section's address on the page, for a link that also works before the scripts run.
export const REPLY_ID = 'dz_rsvp';

// Takes a guest from a link to the reply of the same design, as a browser does for any link inside a page: it scrolls
// there, and whoever uses a keyboard goes on from there. False when the design has none.
export function goToReply(link: HTMLElement): boolean {
    const reply = link.closest('.dz_root')?.querySelector<HTMLElement>('[data-dz-section="rsvp"]');
    if (!reply) return false;
    reply.scrollIntoView({ block: 'start', behavior: link.closest('.dz_still') ? 'auto' : 'smooth' });
    reply.tabIndex = -1;
    reply.focus({ preventScroll: true });
    return true;
}
