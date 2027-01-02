import { describe, expect, it } from 'vitest';

import type { AppConfigResponseDto, AppLandingReviewDto } from '@/lib/api/types';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import { siteReviews } from '@/lib/site/reviews';

const REVIEWS = ['1', '2', '3'].map((id) => ({
    id,
    stars: 5,
    comment: 'Τέλειο.',
    firstName: 'Μαρία',
    role: 'HOST',
    eventType: 'WEDDING',
    locale: 'el',
})) as AppLandingReviewDto[];
const config = (names: unknown): AppConfigResponseDto =>
    ({ ...SITE_CONFIG, landingReviews: REVIEWS, translations: { eventTypes: names } }) as AppConfigResponseDto;

describe('siteReviews', () => {
    it('names the event type as admin has written it', () => {
        const reviews = siteReviews(config({ WEDDING: { name: { el: 'Γάμος', en: 'Wedding' } } }), 'el');
        expect(reviews.map(({ eventName }) => eventName)).toEqual(['Γάμος', 'Γάμος', 'Γάμος']);
    });

    it('falls back to the key, and is empty without the config or in another language', () => {
        expect(siteReviews(config({}), 'el')[0].eventName).toBe('WEDDING');
        expect(siteReviews(null, 'el')).toEqual([]);
        expect(siteReviews(config({}), 'en')).toEqual([]);
    });
});
