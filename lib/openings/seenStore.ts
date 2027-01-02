// Whether this device has opened or skipped an event's opening. localStorage when the browser allows it; a blocked or
// full store remembers for this visit only (as lib/feedModeStore.ts).
const memory = new Set<string>();
const listeners = new Set<() => void>();

function key(eventId: string): string {
    return `storywall.openingSeen.${eventId}`;
}

export function openingSeen(eventId: string): boolean {
    if (memory.has(eventId)) return true;
    try {
        return window.localStorage.getItem(key(eventId)) !== null;
    } catch {
        return false;
    }
}

// The server can't know: undefined until the browser has looked.
export function serverOpeningSeen(): undefined {
    return undefined;
}

export function markOpeningSeen(eventId: string): void {
    if (openingSeen(eventId)) return;
    try {
        window.localStorage.setItem(key(eventId), '1');
    } catch {
        memory.add(eventId);
    }
    listeners.forEach((listener) => listener());
}

export function subscribeOpeningSeen(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
