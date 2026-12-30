import { useTranslations } from 'next-intl';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { HeroArt } from '@/components/site/socialFeed/HeroArt';
import { HeroStrip } from '@/components/site/socialFeed/HeroStrip';
import { landingClickAttributes } from '@/lib/landingTracking';
import type { SocialFeedLinks } from '@/lib/site/socialFeed/links';
import { cn } from '@/lib/utils';

// What the page is about, and the way into the demo.
export function HeroSection({ links }: { links: SocialFeedLinks }) {
    const t = useTranslations('SiteSocialFeed');

    return (
        <section className="relative flex min-h-0 w-full flex-col overflow-x-clip rounded-[0] bg-[linear-gradient(100deg,#d3ecee_0%,#d9f0e6_45%,#f6f8dc_80%,#f8f8dc_100%)] pb-14.5 min-[901px]:mx-auto min-[901px]:mt-1 min-[901px]:mb-0 min-[901px]:block min-[901px]:min-h-158 min-[901px]:w-[min(1048px,100%_-_32px)] min-[901px]:flex-row min-[901px]:overflow-x-visible min-[901px]:rounded-[40px] min-[901px]:pb-0">
            <div className="relative z-1 -order-1 w-auto px-5 pt-8.5 pb-0 min-[901px]:order-0 min-[901px]:w-[58%] min-[901px]:pt-36.5 min-[901px]:pr-0 min-[901px]:pb-30 min-[901px]:pl-29.25 min-[901px]:max-[1081px]:pt-36.5 min-[901px]:max-[1081px]:pr-0 min-[901px]:max-[1081px]:pb-30 min-[901px]:max-[1081px]:pl-15">
                {/* Heading */}
                <h1
                    className={cn(
                        SITE_SERIF,
                        'mx-0 mt-0 mb-5.5 text-[38px] leading-[1.1] font-normal tracking-[-.005em] min-[901px]:mx-0 min-[901px]:mt-0 min-[901px]:mb-6',
                    )}
                >
                    {t.rich('h1', {
                        brand: (chunks) => <span className="block text-[34px] min-[901px]:text-[39px]">{chunks}</span>,
                        g: (chunks) => (
                            <SiteGradient className="block w-fit bg-[linear-gradient(90deg,#f26c6e,#ffb04f_50%,#ffc644)] pb-1.5 text-[clamp(54px,16.4vw,72px)] leading-[1.12] whitespace-nowrap min-[901px]:text-[60px]">
                                {chunks}
                            </SiteGradient>
                        ),
                        line: (chunks) => <span className="mt-2 block text-[22px] leading-[1.3]">{chunks}</span>,
                    })}
                </h1>
                <p className="mx-0 mt-0 mb-6.5 w-auto max-w-none text-[16px] leading-[1.7] min-[901px]:mx-0 min-[901px]:mt-0 min-[901px]:mb-10 min-[901px]:w-91.25 min-[901px]:max-w-95 min-[901px]:text-[15px] min-[901px]:leading-[2]">
                    {t('hero.lead')}
                </p>
                {/* Actions */}
                <div className="flex flex-wrap gap-2.5">
                    <SiteButton
                        arrow
                        href={links.demo}
                        size="product"
                        spark
                        variant="primary"
                        {...landingClickAttributes({ event: 'demo', placement: 'hero' })}
                    >
                        {t('hero.demo')}
                    </SiteButton>
                    {links.designs && (
                        <SiteButton href={links.designs} size="product" variant="secondary">
                            {t('hero.designs')}
                        </SiteButton>
                    )}
                </div>
            </div>
            {/* Phones */}
            <HeroArt />
            {/* Kinds of event */}
            <HeroStrip hrefs={links.occasions} />
        </section>
    );
}
