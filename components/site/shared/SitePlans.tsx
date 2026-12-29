import { useTranslations } from 'next-intl';

import { SitePlanCard, type SitePlanProduct } from '@/components/site/shared/SitePlanCard';
import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { SITE_SECTION } from '@/lib/site/links';
import type { SitePrices } from '@/lib/site/prices';
import { cn } from '@/lib/utils';

const SINGLE_PRODUCTS = ['INVITATION', 'FEED', 'QR', 'WISHBOOK'] as const satisfies readonly SitePlanProduct[];

type SitePlansProps = {
    prices: SitePrices;
    // The space around it: the home page's, or a product page's.
    size: 'home' | 'product';
};

// One card per product on sale, and all four together. Left out while nothing is.
export function SitePlans({ prices: { products, bundle }, size }: SitePlansProps) {
    const t = useTranslations('SiteShared.plans');
    const singles = SINGLE_PRODUCTS.flatMap((product) => {
        const price = products[product];
        return price ? [{ product, price }] : [];
    });
    if (singles.length === 0 && !bundle) return null;

    return (
        <section
            {...landingSectionAttributes('pricing')}
            className={cn(
                'mx-auto px-3 min-[901px]:w-[min(928px,100%-32px)] min-[901px]:px-0 min-[901px]:pt-10',
                size === 'home' ? 'pt-10 pb-2.5 min-[901px]:pb-5' : 'pt-5 pb-15 min-[901px]:pb-22.5',
            )}
            id={SITE_SECTION.packages}
        >
            <SiteSectionHead
                eyebrow={t('eyebrow')}
                intro={t('intro')}
                size="home"
                title={t.rich('heading', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
            />
            {/* Cards */}
            <div className="mx-auto flex max-w-120 flex-col items-center gap-6.5 min-[901px]:max-w-none min-[901px]:flex-row min-[901px]:flex-wrap min-[901px]:items-start min-[901px]:justify-center min-[901px]:gap-4">
                {singles.map(({ product, price }) => (
                    <SitePlanCard key={product} price={price} product={product} />
                ))}
                {/* All four: a row of its own */}
                {bundle && (
                    <div className="flex w-full justify-center">
                        <SitePlanCard before={bundle.before} price={bundle.now} product="ALL" />
                    </div>
                )}
            </div>
        </section>
    );
}
