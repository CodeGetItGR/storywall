// Whether this device has seen the curtain of an event's invitation. localStorage when the browser allows it; a blocked or
// full store remembers for this visit only (as lib/feedModeStore.ts).
const memory = new Set<string>();
// Seen from the tap on, and still over the page until it has left.
const leaving = new Set<string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

const key = (eventId: string) => `storywall.curtainSeen.${eventId}`;

export function curtainSeen(eventId: string): boolean {
    if (memory.has(eventId)) return true;
    try {
        return window.localStorage.getItem(key(eventId)) !== null;
    } catch {
        return false;
    }
}

// The server can't know: undefined until the browser has looked.
export function serverCurtainSeen(): undefined {
    return undefined;
}

export function markCurtainSeen(eventId: string): void {
    memory.add(eventId);
    try {
        window.localStorage.setItem(key(eventId), '1');
    } catch {
        // Kept for this visit.
    }
    notify();
}

// There is none to show on this visit after all: the design can't be drawn.
export function giveUpCurtain(eventId: string): void {
    memory.add(eventId);
    notify();
}

export const curtainLeaving = (eventId: string): boolean => leaving.has(eventId);

export function setCurtainLeaving(eventId: string, isLeaving: boolean): void {
    if (leaving.has(eventId) === isLeaving) return;
    if (isLeaving) leaving.add(eventId);
    else leaving.delete(eventId);
    notify();
}

export function subscribeCurtainSeen(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
