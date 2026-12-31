import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto, AppLandingReviewDto } from '@/lib/api/types';
import { resolveLocalizedText } from '@/lib/localizedText';
import { landingReviewsFor } from '@/lib/reviews';

// eventName: the event type's name, as admin has written it.
export type SiteReview = AppLandingReviewDto & { eventName: string };

export function siteReviews(config: AppConfigResponseDto | null, locale: Locale): SiteReview[] {
    return landingReviewsFor(config?.landingReviews, locale).map((review) => ({
        ...review,
        eventName: resolveLocalizedText(config?.translations?.eventTypes[review.eventType]?.name, locale, review.eventType),
    }));
}
