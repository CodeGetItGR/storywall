'use client';

import { useTranslations } from 'next-intl';

import { SitePlanCard } from '@/components/site/shared/SitePlanCard';
import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { useSiteSelection } from '@/hooks/useSiteSelection';
import { landingSectionAttributes } from '@/lib/landingTracking';
import { SINGLE_PRODUCTS } from '@/lib/site/combinations';
import { SITE_SECTION } from '@/lib/site/links';
import { cn } from '@/lib/utils';

// One card per product the picked event type sells, and all four together. Left out while nothing is on sale.
// size: the space around it, the home page's or a product page's.
export function SitePlans({ size }: { size: 'home' | 'product' }) {
    const { eventType, prices } = useSiteSelection();
    const { bundle, products } = prices;
    const t = useTranslations('SiteShared.plans');
    if (!eventType) return null;
    const singles = SINGLE_PRODUCTS.flatMap((product) => {
        const price = products[product];
        return price ? [{ product, price }] : [];
    });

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
