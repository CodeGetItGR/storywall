// Which events' feed has nothing in the way: its mode is known and no opening is on its way or playing (KAN-349). The
// feed page reports it, and what the layout above it opens by itself waits for it (the role sheet, the announcement
// composer).
const clearEventIds = new Set<string>();
const listeners = new Set<() => void>();

function notify() {
    listeners.forEach((listener) => listener());
}

export function isFeedClear(eventId: string): boolean {
    return clearEventIds.has(eventId);
}

export function subscribeFeedClear(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

// Returns how to take it back.
export function reportFeedClear(eventId: string): () => void {
    clearEventIds.add(eventId);
    notify();
    return () => {
        if (clearEventIds.delete(eventId)) notify();
    };
}
