import { describe, expect, it } from 'vitest';

import { drawsLook } from '@/lib/feedLayout';

describe('drawsLook', () => {
    it('gives the default look to the Invitation alone', () => {
        const view = { look: false, defaultLook: {} };
        expect(drawsLook(view, 'invitation')).toBe(true);
        expect(drawsLook(view, 'feed')).toBe(false);
        expect(drawsLook(view, 'single')).toBe(false);
    });

    it('keeps the look a saved layout needs in every mode', () => {
        expect(drawsLook({ look: true, defaultLook: null }, 'feed')).toBe(true);
        expect(drawsLook({ look: false, defaultLook: null }, 'invitation')).toBe(false);
    });
});
