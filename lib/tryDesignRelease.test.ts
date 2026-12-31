import { describe, expect, it } from 'vitest';

import { showsNewLanding } from '@/lib/newLandingRelease';
import { showsTryDesign } from '@/lib/tryDesignRelease';

describe('showsTryDesign', () => {
    it.each([{ VERCEL_ENV: 'production' }, { VERCEL_ENV: 'production', NEXT_PUBLIC_APP_ENV: 'staging' }, { VERCEL_ENV: 'preview' }, {}])(
        'shows where the new landing pages do: %o',
        (env) => {
            expect(showsTryDesign(env)).toBe(showsNewLanding(env));
        },
    );

    it('is off on production until they are', () => {
        expect(showsTryDesign({ VERCEL_ENV: 'production' })).toBe(false);
    });
});
