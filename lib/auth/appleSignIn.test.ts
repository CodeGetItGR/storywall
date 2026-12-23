import { describe, expect, it } from 'vitest';

import { appleProfileName } from '@/lib/auth/appleSignIn';

const authorization = { id_token: 'apple-id-token' };

describe('appleProfileName', () => {
    it('returns the trimmed name from a first sign-in', () => {
        expect(appleProfileName({ authorization, user: { name: { firstName: ' Maria ', lastName: 'Papadopoulou ' } } })).toEqual({
            firstName: 'Maria',
            lastName: 'Papadopoulou',
        });
    });

    it('returns undefined when Apple sent no user, as on every later sign-in', () => {
        expect(appleProfileName({ authorization })).toBeUndefined();
    });

    it('returns undefined when both names are blank', () => {
        expect(appleProfileName({ authorization, user: { name: { firstName: ' ', lastName: '' } } })).toBeUndefined();
    });

    it('keeps one name when only one was shared', () => {
        expect(appleProfileName({ authorization, user: { name: { firstName: 'Maria' } } })).toEqual({ firstName: 'Maria', lastName: undefined });
    });
});
