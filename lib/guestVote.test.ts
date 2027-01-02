import { afterEach, describe, expect, it, vi } from 'vitest';

import { guestVoteKey, guestVoteSource, saveGuestVoteKey } from '@/lib/guestVote';

afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
});

describe('the key to a vote', () => {
    it('is kept per event', () => {
        saveGuestVoteKey('e1', 'key-1');
        expect(window.localStorage.getItem('storywall.guestVote.e1')).toBe('key-1');
        expect(guestVoteKey('e1')).toBe('key-1');
        expect(guestVoteKey('e2')).toBeNull();
    });

    it('lasts for the visit where the browser stores nothing', () => {
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('full');
        });
        saveGuestVoteKey('blocked', 'key-2');
        expect(guestVoteKey('blocked')).toBe('key-2');
    });

    it('a newer key replaces one kept for the visit', () => {
        const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('full');
        });
        saveGuestVoteKey('again', 'old');
        full.mockRestore();
        saveGuestVoteKey('again', 'new');
        window.localStorage.clear();
        expect(guestVoteKey('again')).toBeNull();
    });
});

describe('guestVoteSource', () => {
    const page = { token: 'join', eventId: 'e1', joinHref: null, isDemo: false };

    it('votes from the link where nobody can join', () => {
        expect(guestVoteSource(page)).toEqual({ token: 'join', eventId: 'e1' });
    });

    it('leaves an event with Social Feed, and the demo, as they are', () => {
        expect(guestVoteSource({ ...page, joinHref: '/invite/abc' })).toBeNull();
        expect(guestVoteSource({ ...page, isDemo: true })).toBeNull();
    });
});
