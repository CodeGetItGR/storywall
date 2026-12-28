// The most balloons somebody popped on this phone, for each event.
const keyOf = (eventId: string) => `storywall.gameBest.${eventId}`;

export function readBest(eventId: string): number {
    try {
        const best = Number(window.localStorage.getItem(keyOf(eventId)));
        return Number.isSafeInteger(best) && best > 0 ? best : 0;
    } catch {
        return 0;
    }
}

export function saveBest(eventId: string, score: number): void {
    try {
        window.localStorage.setItem(keyOf(eventId), String(score));
    } catch {
        // Storage is off or full: the record counts for as long as the page is open (useDesignGame).
    }
}
