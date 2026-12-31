// Boy or Girl? on an invitation without Social Feed: a guest votes from its link, with a name and no account.

export const VOTE_TOKEN_HEADER = 'X-Vote-Token';

export const guestVoteKeys = {
    view: (token: string) => ['guest-vote', token] as const,
};

export type GuestVoteSource = { token: string; eventId: string };

// Where the signed-out page takes votes itself. Null where guests can join, since members vote inside the event, and in
// the demo, which takes none.
export function guestVoteSource({
    token,
    eventId,
    joinHref,
    isDemo,
}: GuestVoteSource & { joinHref: string | null; isDemo: boolean }): GuestVoteSource | null {
    return joinHref === null && !isDemo ? { token, eventId } : null;
}

// The key to this browser's vote, so voting again changes it. Only the key is kept, never the name. A browser that
// stores nothing keeps it for this visit.
const unsaved = new Map<string, string>();

const storageKey = (eventId: string) => `storywall.guestVote.${eventId}`;

export function guestVoteKey(eventId: string): string | null {
    try {
        return unsaved.get(eventId) ?? window.localStorage.getItem(storageKey(eventId));
    } catch {
        return null;
    }
}

export function saveGuestVoteKey(eventId: string, key: string): void {
    try {
        window.localStorage.setItem(storageKey(eventId), key);
        unsaved.delete(eventId);
    } catch {
        unsaved.set(eventId, key);
    }
}
