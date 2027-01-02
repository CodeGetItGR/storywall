import { describe, expect, it } from 'vitest';

import { isInvitationSlug, publishedInvitationPath, publishedInvitationShareImagePath } from '@/lib/invitation/inviteHost';

describe('isInvitationSlug', () => {
    it('takes the links the backend gives out', () => {
        expect(isInvitationSlug('maria-and-nikos-2026')).toBe(true);
        expect(isInvitationSlug('abc')).toBe(true);
        expect(isInvitationSlug('a'.repeat(60))).toBe(true);
    });

    it('turns down anything the backend would never give out', () => {
        for (const value of ['ab', 'a'.repeat(61), 'Maria', 'maria--nikos', '-maria', 'maria-', 'μαρία', 'maria_nikos', 'a b']) {
            expect(isInvitationSlug(value)).toBe(false);
        }
    });
});

describe('publishedInvitationPath', () => {
    it('is the page on the main site', () => {
        expect(publishedInvitationPath('maria-and-nikos')).toBe('/save-my-date/i/maria-and-nikos');
    });
});

describe('publishedInvitationShareImagePath', () => {
    it('sits under the invitation page and changes with each publish', () => {
        expect(publishedInvitationShareImagePath('maria-and-nikos')).toBe('/save-my-date/i/maria-and-nikos/share-image');
        const first = publishedInvitationShareImagePath('maria-and-nikos', '2026-11-10T09:00:00Z');
        const second = publishedInvitationShareImagePath('maria-and-nikos', '2026-11-10T09:05:00Z');
        expect(first).toMatch(/^\/save-my-date\/i\/maria-and-nikos\/share-image\?v=[a-z0-9]+$/);
        expect(second).not.toBe(first);
    });

    it('leaves the version out when the publish time is unreadable', () => {
        expect(publishedInvitationShareImagePath('maria-and-nikos', 'soon')).toBe('/save-my-date/i/maria-and-nikos/share-image');
    });
});
