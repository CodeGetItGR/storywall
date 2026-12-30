import { useTranslations } from 'next-intl';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import { landingClickAttributes, landingSectionAttributes } from '@/lib/landingTracking';
import { cn } from '@/lib/utils';

const BUTTON = 'h-14 w-full px-7.5 text-[16px] min-[901px]:h-14 min-[901px]:w-auto min-[901px]:px-7.5 min-[901px]:text-[16px]';

// The last invitation to try it.
// packagesHref: null while nothing is on sale.
export function FinalSection({ demoHref, packagesHref }: { demoHref: string; packagesHref: string | null }) {
    const t = useTranslations('SiteSocialFeed.final');

    return (
        <section className={SITE_WRAP} {...landingSectionAttributes('final_cta')}>
            <div className="relative mx-0 mt-16 mb-5 overflow-hidden rounded-[26px] border border-[#f6d6cf] bg-[linear-gradient(120deg,#ffeedd_0%,#fde6e4_50%,#fbe1ec_100%)] px-5 py-14 text-center shadow-[0_30px_60px_-40px_rgba(242,108,110,.45)] before:pointer-events-none before:absolute before:-top-40 before:-left-30 before:size-105 before:rounded-full before:bg-[radial-gradient(circle,rgba(255,255,255,.85),rgba(255,255,255,0)_70%)] before:content-[''] after:pointer-events-none after:absolute after:-right-35 after:-bottom-45 after:size-115 after:rounded-full after:bg-[radial-gradient(circle,rgba(255,190,120,.35),rgba(255,190,120,0)_70%)] after:content-[''] min-[901px]:mx-0 min-[901px]:mt-25 min-[901px]:mb-5 min-[901px]:rounded-[36px] min-[901px]:px-8 min-[901px]:py-21">
                <div className="relative z-1">
                    <h2
                        className={cn(
                            SITE_SERIF,
                            'mx-auto my-0 max-w-225 text-[clamp(34px,4vw,52px)] leading-[1.08] font-normal tracking-[-.015em] text-balance',
                        )}
                    >
                        {t.rich('title', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
                    </h2>
                    <p className="mx-auto mt-3.5 max-w-140 text-[19px] leading-[1.5] font-normal text-balance text-[#555]">{t('text')}</p>
                    {/* Actions */}
                    <div className="mt-8 flex flex-wrap justify-center gap-3.5">
                        <SiteButton
                            arrow
                            className={BUTTON}
                            href={demoHref}
                            size="product"
                            spark
                            variant="primary"
                            {...landingClickAttributes({ event: 'demo', placement: 'final_cta' })}
                        >
                            {t('demo')}
                        </SiteButton>
                        {packagesHref && (
                            <SiteButton
                                arrow
                                className={BUTTON}
                                href={packagesHref}
                                size="product"
                                variant="secondary"
                                {...landingClickAttributes({ event: 'plans', placement: 'final_cta' })}
                            >
                                {t('packages')}
                            </SiteButton>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
