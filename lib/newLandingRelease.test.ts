import { describe, expect, it } from 'vitest';

import { NEW_LANDING_LAUNCHED, showsNewLanding } from '@/lib/newLandingRelease';

describe('showsNewLanding', () => {
    it('is not launched yet', () => {
        expect(NEW_LANDING_LAUNCHED).toBe(false);
    });

    it('is off on production until launch', () => {
        expect(showsNewLanding({ VERCEL_ENV: 'production' })).toBe(false);
    });

    it('shows on staging, previews and locally', () => {
        expect(showsNewLanding({ VERCEL_ENV: 'production', NEXT_PUBLIC_APP_ENV: 'staging' })).toBe(true);
        expect(showsNewLanding({ VERCEL_ENV: 'preview' })).toBe(true);
        expect(showsNewLanding({})).toBe(true);
    });
});
