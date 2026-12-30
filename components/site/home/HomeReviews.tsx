import { useTranslations } from 'next-intl';

import { ReviewEventType } from '@/components/site/home/ReviewEventType';
import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { AppLandingReviewDto } from '@/lib/api/types';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { REVIEW_STAR_VALUES } from '@/lib/reviews';
import { cn } from '@/lib/utils';

// `reviews` comes from landingReviewsFor: enough approved ones in this language, or none.
export function HomeReviews({ reviews }: { reviews: readonly AppLandingReviewDto[] }) {
    const t = useTranslations('SiteHome.reviews');
    const label = useTranslations('LandingPage.reviews');
    if (reviews.length === 0) return null;

    return (
        <section
            {...landingSectionAttributes('reviews')}
            className={cn(SITE_WRAP, 'pt-10 pb-1.5 max-[900px]:w-full max-[900px]:px-5 min-[901px]:pt-11')}
            id="reviews"
        >
            {/* Heading */}
            <SiteSectionHead
                className="mb-5.5 min-[901px]:mb-6.5"
                eyebrow={t('eyebrow')}
                size="home"
                title={t.rich('heading', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
            />
            {/* Reviews */}
            <div className="grid gap-3 min-[901px]:grid-cols-3 min-[901px]:gap-4.5">
                {reviews.map(({ id, comment, eventType, firstName, stars }) => (
                    <figure
                        className="flex flex-col gap-3 rounded-[18px] bg-[#fbf6f2] p-5 min-[901px]:gap-3.5 min-[901px]:rounded-[20px] min-[901px]:p-5.5"
                        key={id}
                    >
                        <p
                            aria-label={label('stars', { count: stars })}
                            className="text-[16px] leading-none tracking-[3px] text-[#e9a23b]"
                            role="img"
                        >
                            {REVIEW_STAR_VALUES.map((count) => (count <= stars ? '★' : '☆')).join('')}
                        </p>
                        <blockquote className={cn(SITE_SERIF, 'text-[17px] leading-[1.45] whitespace-pre-wrap')}>
                            {t('quote', { text: comment })}
                        </blockquote>
                        <figcaption className="mt-auto text-[14px] text-[#555]">
                            <b className="text-[#141414]">{firstName}</b> · <ReviewEventType eventType={eventType} />
                        </figcaption>
                    </figure>
                ))}
            </div>
        </section>
    );
}
