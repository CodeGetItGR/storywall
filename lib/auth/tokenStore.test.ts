import { afterEach, describe, expect, it } from 'vitest';

import type { AuthSessionDto } from '@/lib/api/types';
import { clearSession, getAuthState, setSession, updateSessionProfile } from '@/lib/auth/tokenStore';

function session(overrides: Partial<AuthSessionDto> = {}): AuthSessionDto {
    return {
        accessToken: 'token-1',
        userId: 'user-1',
        email: 'host@example.test',
        role: 'USER',
        firstName: 'Host',
        lastName: null,
        profilePictureUrl: null,
        authProvider: 'LOCAL',
        isGuestAccount: false,
        status: 'ACTIVE',
        createdAt: '2026-09-01T00:00:00Z',
        ...overrides,
    };
}

function signInVerified() {
    setSession(session());
    updateSessionProfile({ firstName: 'Host', lastName: null, profilePictureUrl: null, emailVerified: true });
}

describe('setSession and email verification', () => {
    afterEach(() => clearSession());

    it('keeps the email verification on a refresh for the same account', () => {
        signInVerified();

        setSession(session({ accessToken: 'token-2' }));

        expect(getAuthState().accessToken).toBe('token-2');
        expect(getAuthState().emailVerified).toBe(true);
    });

    it('resets it when another account signs in', () => {
        signInVerified();

        setSession(session({ accessToken: 'token-2', userId: 'user-2', email: 'other@example.test' }));

        expect(getAuthState().emailVerified).toBeNull();
    });

    it('resets it when the email changed', () => {
        signInVerified();

        setSession(session({ accessToken: 'token-2', email: 'new@example.test' }));

        expect(getAuthState().emailVerified).toBeNull();
    });

    it('resets it after a sign-out', () => {
        signInVerified();
        clearSession();

        setSession(session({ accessToken: 'token-2' }));

        expect(getAuthState().emailVerified).toBeNull();
    });
});
