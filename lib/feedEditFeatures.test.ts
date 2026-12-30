import { describe, expect, it } from 'vitest';

import { type FeedEditFeatures, feedEditFeatures } from '@/lib/feedEditing';

const on = (features: FeedEditFeatures) =>
    Object.entries(features)
        .filter(([, value]) => value)
        .map(([name]) => name)
        .sort();

const ALL = [
    'typesTitle',
    'eventParts',
    'invitationThemes',
    'wallThemes',
    'coverPhoto',
    'addons',
    'feedSections',
    'eventLinks',
    'textPresets',
    'photoLimit',
    'tour',
];

describe('feedEditFeatures', () => {
    it("gives a host everything but the RSVP picture and the admin's options", () => {
        expect(on(feedEditFeatures('all'))).toEqual([...ALL].sort());
    });

    it("gives an admin's theme its design and nothing of an event", () => {
        expect(on(feedEditFeatures('theme'))).toEqual(['adminOptions', 'eventLinks', 'rsvpPicture', 'textPresets']);
    });

    it('gives a visitor the event itself, and nothing that needs an account or Social Feed', () => {
        expect(on(feedEditFeatures('visitor'))).toEqual(
            ['typesTitle', 'eventParts', 'invitationThemes', 'coverPhoto', 'photoLimit', 'tour', 'rsvpPicture'].sort(),
        );
    });

    it('names every feature for everyone', () => {
        const names = (scope: 'all' | 'theme' | 'visitor') => Object.keys(feedEditFeatures(scope)).sort();
        expect(names('theme')).toEqual(names('all'));
        expect(names('visitor')).toEqual(names('all'));
    });
});
