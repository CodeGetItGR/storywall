// The key opens a trial that belongs to no account. It stays in this browser until the trial is claimed or expires.

const STORAGE_KEY = 'storywall.invitationTrials';

export type TrialKey = { token: string; themeSlug: string; expiresAt: string };
type TrialKeys = Record<string, TrialKey>;

// Keys this browser refused to store: they last while the page is open.
const unsaved = new Map<string, TrialKey>();

function isTrialKey(value: unknown): value is TrialKey {
    if (!value || typeof value !== 'object') return false;
    const { token, themeSlug, expiresAt } = value as Record<string, unknown>;
    return typeof token === 'string' && token !== '' && typeof themeSlug === 'string' && typeof expiresAt === 'string';
}

// An end that can't be read counts as passed.
const isLive = ({ expiresAt }: TrialKey): boolean => Date.parse(expiresAt) > Date.now();

function readStored(): TrialKeys {
    try {
        const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
        if (!parsed || typeof parsed !== 'object') return {};
        return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, TrialKey] => isTrialKey(entry[1])));
    } catch {
        return {};
    }
}

function writeStored(keys: TrialKeys): boolean {
    try {
        if (Object.keys(keys).length === 0) window.localStorage.removeItem(STORAGE_KEY);
        else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
        return true;
    } catch {
        return false;
    }
}

function liveKeys(): TrialKeys {
    const keys = { ...readStored(), ...Object.fromEntries(unsaved) };
    return Object.fromEntries(Object.entries(keys).filter(([, key]) => isLive(key)));
}

// false: this browser can't remember it, so the invitation is lost with the page.
export function saveTrialKey(id: string, key: TrialKey): boolean {
    if (writeStored({ ...liveKeys(), [id]: key })) {
        unsaved.clear();
        return true;
    }
    unsaved.set(id, key);
    return false;
}

// null once expired.
export function trialKey(id: string): TrialKey | null {
    return liveKeys()[id] ?? null;
}

// The unfinished one of that design; of several, the last changed.
export function trialForTheme(themeSlug: string): string | null {
    const ofTheme = Object.entries(liveKeys()).filter(([, key]) => key.themeSlug === themeSlug);
    return ofTheme.toSorted(([, left], [, right]) => Date.parse(right.expiresAt) - Date.parse(left.expiresAt))[0]?.[0] ?? null;
}

// Every save moves the end.
export function moveTrialExpiry(id: string, expiresAt: string): void {
    const key = trialKey(id);
    if (key) saveTrialKey(id, { ...key, expiresAt });
}

export function forgetTrialKey(id: string): void {
    unsaved.delete(id);
    const stored = readStored();
    if (!(id in stored)) return;
    delete stored[id];
    writeStored(stored);
}
