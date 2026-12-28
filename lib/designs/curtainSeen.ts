// Whether this device has seen the curtain of an event's invitation. localStorage when the browser allows it; a blocked or
// full store remembers for this visit only (as lib/feedModeStore.ts).
const memory = new Set<string>();
const listeners = new Set<() => void>();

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
    listeners.forEach((listener) => listener());
}

export function subscribeCurtainSeen(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
