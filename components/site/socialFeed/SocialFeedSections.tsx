import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { SiteFaq } from '@/components/site/shared/SiteFaq';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { EventsSection } from '@/components/site/socialFeed/EventsSection';
import { FeedSection } from '@/components/site/socialFeed/FeedSection';
import { FinalSection } from '@/components/site/socialFeed/FinalSection';
import { HeroSection } from '@/components/site/socialFeed/HeroSection';
import { HostSection } from '@/components/site/socialFeed/HostSection';
import { QrSection } from '@/components/site/socialFeed/QrSection';
import { RsvpSection } from '@/components/site/socialFeed/RsvpSection';
import { StepsSection } from '@/components/site/socialFeed/StepsSection';
import type { SocialFeedLinks } from '@/lib/site/socialFeed/links';
import type { FaqEntry } from '@/lib/structuredData';

// The page's sections in their order. `plans` comes from outside, because its prices are read on the server.
export function SocialFeedSections({ links, plans }: { links: SocialFeedLinks; plans: ReactNode }) {
    const t = useTranslations('SiteSocialFeed.faq');

    return (
        <>
            {/* Hero */}
            <HeroSection links={links} />
            {/* How it works */}
            <StepsSection />
            {/* The feed */}
            <FeedSection />
            {/* QR photos */}
            <QrSection moreHref={links.qr} />
            {/* Replies to the invitation */}
            <RsvpSection moreHref={links.rsvp} />
            {/* Kinds of event */}
            <EventsSection hrefs={links.occasions} />
            {/* The host's side */}
            <HostSection />
            {/* Plans */}
            {plans}
            {/* Questions */}
            <SiteFaq
                heading={t.rich('heading', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
                items={t.raw('items') as FaqEntry[]}
                size="product"
            />
            {/* Last call */}
            <FinalSection demoHref={links.demo} packagesHref={links.packages} />
        </>
    );
}
