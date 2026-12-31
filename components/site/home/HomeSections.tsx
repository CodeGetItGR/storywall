import type { ReactNode } from 'react';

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
import { SiteShowcase } from '@/components/site/shared/SiteShowcase';
import type { AppLandingReviewDto } from '@/lib/api/types';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { showsBundle } from '@/lib/site/home/sections';
import { SITE_SECTION } from '@/lib/site/links';
import type { SitePackages } from '@/lib/site/packages';
import type { SitePrices } from '@/lib/site/prices';
import { showcaseOccasions } from '@/lib/site/showcase';
import type { TryDesigns } from '@/lib/site/tryDesign';

type HomeSectionsProps = {
    packages: SitePackages;
    plans: ReactNode;
    prices: SitePrices;
    reviews: readonly AppLandingReviewDto[];
    themes: readonly InvitationThemeCardDto[];
    tryDesigns: TryDesigns;
};

// The home page between its header and its footer.
export function HomeSections({ packages, plans, prices, reviews, themes, tryDesigns }: HomeSectionsProps) {
    return (
        <>
            <HomeHero />
            <HomeSteps />
            {/* Products. Without designs the header's "Occasions" link has no showcase to open, so it opens them. */}
            {showcaseOccasions(themes).length === 0 ? (
                <div className="min-[901px]:mb-7.75" id={SITE_SECTION.occasions}>
                    <HomeInvitation />
                </div>
            ) : (
                <HomeInvitation />
            )}
            <SiteShowcase page="home" themes={themes} tryDesigns={tryDesigns} />
            <HomeFeed />
            <HomeQr />
            <HomeWishbook />
            {/* All together */}
            <HomeJourney packages={packages} prices={prices} />
            {showsBundle(prices) && <HomeCombo prices={prices} />}
            <HomeReviews reviews={reviews} />
            {/* Plans. Ads, notices and older pages still link to #pricing. */}
            <div id="pricing">{plans}</div>
            <HomeFaq />
            <HomePartners />
        </>
    );
}
