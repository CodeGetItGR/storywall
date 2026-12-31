import { HomeCombo } from '@/components/site/home/HomeCombo';
import { HomeFaq } from '@/components/site/home/HomeFaq';
import { HomeFeed } from '@/components/site/home/HomeFeed';
import { HomeHero } from '@/components/site/home/HomeHero';
import { HomeInvitation } from '@/components/site/home/HomeInvitation';
import { HomeJourney } from '@/components/site/home/HomeJourney';
import { HomePartners } from '@/components/site/home/HomePartners';
import { HomeQr } from '@/components/site/home/HomeQr';
import { HomeReviews } from '@/components/site/home/HomeReviews';
import { HomeSteps } from '@/components/site/home/HomeSteps';
import { HomeWishbook } from '@/components/site/home/HomeWishbook';
import { SitePlans } from '@/components/site/shared/SitePlans';
import { SiteShowcase } from '@/components/site/shared/SiteShowcase';
import { WhenOffered } from '@/components/site/shared/WhenOffered';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { SITE_SECTION } from '@/lib/site/links';
import type { SiteReview } from '@/lib/site/reviews';
import { showcaseOccasions } from '@/lib/site/showcase';
import type { TryDesigns } from '@/lib/site/tryDesign';

type HomeSectionsProps = {
    reviews: readonly SiteReview[];
    themes: readonly InvitationThemeCardDto[];
    tryDesigns: TryDesigns;
};

// The home page between its header and its footer.
export function HomeSections({ reviews, themes, tryDesigns }: HomeSectionsProps) {
    // The header's "Products" link opens the first product, or its place while it isn't sold.
    const invitation = (
        <WhenOffered otherwise={<div id={SITE_SECTION.products} />} product="INVITATION">
            <HomeInvitation />
        </WhenOffered>
    );

    return (
        <>
            <HomeHero />
            <HomeSteps />
            {/* Products. Without designs the header's "Occasions" link has no showcase to open, so it opens them. */}
            {showcaseOccasions(themes).length === 0 ? (
                <div className="min-[901px]:mb-7.75" id={SITE_SECTION.occasions}>
                    {invitation}
                </div>
            ) : (
                invitation
            )}
            <SiteShowcase page="home" themes={themes} tryDesigns={tryDesigns} />
            <WhenOffered product="FEED">
                <HomeFeed />
            </WhenOffered>
            <WhenOffered product="QR">
                <HomeQr />
            </WhenOffered>
            <WhenOffered product="WISHBOOK">
                <HomeWishbook />
            </WhenOffered>
            {/* All together */}
            <HomeJourney />
            <WhenOffered product="ALL">
                <HomeCombo />
            </WhenOffered>
            <HomeReviews reviews={reviews} />
            {/* Plans. Ads, notices and older pages still link to #pricing. */}
            <div id="pricing">
                <SitePlans size="home" />
            </div>
            <HomeFaq />
            <HomePartners />
        </>
    );
}
