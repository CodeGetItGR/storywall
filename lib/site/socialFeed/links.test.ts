import { beforeEach, describe, expect, it, vi } from 'vitest';

import { socialFeedLinks } from '@/lib/site/socialFeed/links';

const state = vi.hoisted(() => ({ live: true }));
vi.mock('@/lib/newLandingRelease', () => ({ showsNewLanding: () => state.live }));

const OPEN = { hasDesigns: true, live: [], packages: 'shown' } as const;

beforeEach(() => {
    state.live = true;
});

describe('socialFeedLinks', () => {
    it('goes to the demo, and to the designs on the home page', () => {
        expect(socialFeedLinks('el', OPEN)).toMatchObject({ demo: '/demo/wedding/feed', designs: '/el#sxedia' });
        expect(socialFeedLinks('en', OPEN).designs).toBe('/#sxedia');
    });

    it('has no link to the designs while there is none', () => {
        expect(socialFeedLinks('el', { ...OPEN, hasDesigns: false }).designs).toBeNull();
    });

    it('goes to the other product pages once they are open', () => {
        expect(socialFeedLinks('el', OPEN)).toMatchObject({ qr: '/el/qr-photo-upload', rsvp: '/el/ilektroniko-prosklitirio#rsvp' });
        state.live = false;
        expect(socialFeedLinks('el', OPEN)).toMatchObject({ qr: null, rsvp: null });
    });

    it('has a link only for the occasions whose page is open, and none for corporate events', () => {
        const { occasions } = socialFeedLinks('el', { ...OPEN, live: ['WEDDING', 'CORPORATE' as never] });
        expect(occasions).toEqual({ WEDDING: '/el/gamos', BAPTISM: null, GENDER_REVEAL: null, PRIVATE_PARTY: null });
    });
});
