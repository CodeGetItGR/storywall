import { getTranslations } from 'next-intl/server';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes, landingSectionAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

const BUTTON = 'h-14 w-full text-[16px] min-[901px]:h-14 min-[901px]:w-auto min-[901px]:px-7.5 min-[901px]:text-[16px]';

// packagesHref: where the packages button goes; null while nothing is on sale.
export async function QrClosing({ locale, packagesHref }: { locale: Locale; packagesHref: string | null }) {
    const t = await getTranslations({ locale, namespace: 'SiteQr.closing' });

    return (
        <section {...landingSectionAttributes('final_cta')} aria-label={t('label')} className={SITE_WRAP}>
            <div className="relative mt-16 mb-5 overflow-hidden rounded-[26px] border border-[#f6d6cf] bg-[radial-gradient(circle_at_90px_50px,rgba(255,255,255,.85),rgba(255,255,255,0)_147px),radial-gradient(circle_at_calc(100%-90px)_calc(100%-50px),rgba(255,190,120,.35),rgba(255,190,120,0)_161px),linear-gradient(120deg,#ffeedd_0%,#fde6e4_50%,#fbe1ec_100%)] px-5 py-14 text-center shadow-[0_30px_60px_-40px_rgba(242,108,110,.45)] min-[901px]:mt-25 min-[901px]:rounded-[36px] min-[901px]:px-8 min-[901px]:py-21">
                {/* Words */}
                <h2
                    className={cn(
                        SITE_SERIF,
                        'mx-auto max-w-225 text-[clamp(34px,4vw,52px)] leading-[1.08] font-normal tracking-[-.015em] text-balance',
                    )}
                >
                    {t.rich('title', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
                </h2>
                <p className="mt-3.5 mb-4">{t('text')}</p>
                {/* Demo and plans */}
                <div className="mt-8 flex flex-wrap justify-center gap-3.5">
                    <SiteButton
                        arrow
                        spark
                        {...landingClickAttributes({ event: 'demo', placement: 'final_cta' })}
                        className={BUTTON}
                        href={routes.demo}
                        size="product"
                        variant="primary"
                    >
                        {t('demo')}
                    </SiteButton>
                    {packagesHref && (
                        <SiteButton
                            arrow
                            {...landingClickAttributes({ event: 'plans', placement: 'final_cta' })}
                            className={BUTTON}
                            href={packagesHref}
                            size="product"
                            variant="secondary"
                        >
                            {t('packages')}
                        </SiteButton>
                    )}
                </div>
            </div>
        </section>
    );
}
