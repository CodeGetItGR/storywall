// A join page's next (KAN-246): the page of the event to land on after joining, such as a module block's tool on the
// signed-out feed. Followed only inside that event, so a shared link can't send a new member anywhere else.
export function inviteNextPath(next: string | null | undefined, eventId: string | null | undefined): string | null {
    if (!next || !eventId) return null;
    if (!next.startsWith(`/events/${eventId}/`)) return null;
    if (/[\s\\]|\/\/|\/\.\.?(\/|$|\?|#)/.test(next)) return null;
    return next;
}
