import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { forgetTrialKey, moveTrialExpiry, saveTrialKey, trialForTheme, type TrialKey, trialKey } from '@/lib/invitationTrial/keys';

const STORAGE_KEY = 'storywall.invitationTrials';
const DAY = 86_400_000;
const NOW = Date.parse('2026-12-31T10:00:00Z');
const inDays = (days: number) => new Date(NOW + days * DAY).toISOString();
const key = (over: Partial<TrialKey> = {}): TrialKey => ({ token: 'tok-1', themeSlug: 'olive', expiresAt: inDays(7), ...over });
const stored = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null') as unknown;

function blockWrites() {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('blocked', 'QuotaExceededError');
    });
}

beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
    vi.restoreAllMocks();
    for (const id of ['a', 'b', 'c']) forgetTrialKey(id);
    window.localStorage.clear();
    vi.useRealTimers();
});

describe('trial keys', () => {
    it('keeps a key in this browser until it expires', () => {
        expect(saveTrialKey('a', key())).toBe(true);
        expect(stored()).toEqual({ a: key() });
        expect(trialKey('a')).toEqual(key());
        expect(trialKey('b')).toBeNull();
        vi.setSystemTime(NOW + 7 * DAY);
        expect(trialKey('a')).toBeNull();
    });

    it('drops expired keys when another is kept', () => {
        saveTrialKey('a', key({ expiresAt: inDays(1) }));
        vi.setSystemTime(NOW + 2 * DAY);
        saveTrialKey('b', key());
        expect(stored()).toEqual({ b: key() });
    });

    it('moves the end after a save, and does nothing for a trial it holds no key of', () => {
        saveTrialKey('a', key());
        moveTrialExpiry('a', inDays(9));
        moveTrialExpiry('b', inDays(9));
        expect(stored()).toEqual({ a: key({ expiresAt: inDays(9) }) });
    });

    it('forgets a key, and clears the store after the last one', () => {
        saveTrialKey('a', key());
        saveTrialKey('b', key({ token: 'tok-2' }));
        forgetTrialKey('a');
        expect(trialKey('a')).toBeNull();
        expect(trialKey('b')?.token).toBe('tok-2');
        forgetTrialKey('b');
        expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('ignores a broken store and broken entries', () => {
        window.localStorage.setItem(STORAGE_KEY, '{"a":');
        expect(trialKey('a')).toBeNull();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ a: { token: '', themeSlug: 'olive', expiresAt: inDays(7) }, b: key(), c: key({ expiresAt: 'soon' }) }));
        expect(trialKey('a')).toBeNull();
        expect(trialKey('b')).toEqual(key());
        expect(trialKey('c')).toBeNull();
    });
});

describe('trialForTheme', () => {
    it("finds the design's unfinished invitation, the last changed of several", () => {
        saveTrialKey('a', key({ expiresAt: inDays(5) }));
        saveTrialKey('b', key({ expiresAt: inDays(6) }));
        saveTrialKey('c', key({ themeSlug: 'rose' }));
        expect(trialForTheme('olive')).toBe('b');
        expect(trialForTheme('rose')).toBe('c');
        expect(trialForTheme('none')).toBeNull();
        vi.setSystemTime(NOW + 6 * DAY);
        expect(trialForTheme('olive')).toBeNull();
    });
});

describe('a browser that cannot keep keys', () => {
    it('says so, and holds the key while the page is open', () => {
        blockWrites();
        expect(saveTrialKey('a', key())).toBe(false);
        expect(trialKey('a')).toEqual(key());
        expect(trialForTheme('olive')).toBe('a');
        moveTrialExpiry('a', inDays(8));
        expect(trialKey('a')?.expiresAt).toBe(inDays(8));
        forgetTrialKey('a');
        expect(trialKey('a')).toBeNull();
    });

    it('works when reading is refused too', () => {
        blockWrites();
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new DOMException('blocked', 'SecurityError');
        });
        expect(saveTrialKey('a', key())).toBe(false);
        expect(trialKey('a')).toEqual(key());
    });

    it('keeps the moved end of a stored key it can no longer write', () => {
        saveTrialKey('a', key());
        blockWrites();
        moveTrialExpiry('a', inDays(9));
        expect(trialKey('a')?.expiresAt).toBe(inDays(9));
    });
});
