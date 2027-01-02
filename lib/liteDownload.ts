// A lite event's "download everything" (the gallery archive, or the wishbook book) belongs to its page, but the phone
// bar's ☰ is drawn by the layout. The page publishes its handler here and the bar reads it, like lib/feedBar.ts.

export type LiteDownload = { eventId: string; run: () => void };

let current: LiteDownload | null = null;
const listeners = new Set<() => void>();

export function publishLiteDownload(download: LiteDownload | null): void {
    if (current === download) return;
    current = download;
    listeners.forEach((listener) => listener());
}

export function subscribeLiteDownload(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function liteDownloadSnapshot(): LiteDownload | null {
    return current;
}

// Nothing is published while the server renders.
export function serverLiteDownloadSnapshot(): null {
    return null;
}
