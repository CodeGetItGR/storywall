// The Save my date theme the wizard couldn't save to a new event before checkout (KAN-345): event id to theme slug,
// in this browser. The feed tries it again on the host's first visit, then forgets it.
export const PENDING_FEED_THEME_KEY = 'storywall.pendingFeedTheme';

function readAll(): Record<string, string> {
    try {
        const raw = JSON.parse(window.localStorage.getItem(PENDING_FEED_THEME_KEY) ?? 'null') as unknown;
        if (!raw || typeof raw !== 'object') return {};
        return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== ''));
    } catch {
        return {};
    }
}

function writeAll(all: Record<string, string>): void {
    try {
        if (Object.keys(all).length === 0) window.localStorage.removeItem(PENDING_FEED_THEME_KEY);
        else window.localStorage.setItem(PENDING_FEED_THEME_KEY, JSON.stringify(all));
    } catch {
        // Storage blocked: nothing is retried, and the event stays on the plain look until the host picks a theme.
    }
}

export function rememberPendingFeedTheme(eventId: string, slug: string): void {
    writeAll({ ...readAll(), [eventId]: slug });
}

export function readPendingFeedTheme(eventId: string): string | null {
    return readAll()[eventId] ?? null;
}

export function forgetPendingFeedTheme(eventId: string): void {
    const all = readAll();
    if (!(eventId in all)) return;
    delete all[eventId];
    writeAll(all);
}
