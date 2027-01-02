import { useLocale, useTranslations } from 'next-intl';

import { HomePackagesAnchor } from '@/components/site/home/HomePackagesAnchor';
import { JourneyPrice } from '@/components/site/home/JourneyPrice';
import { JourneyProducts } from '@/components/site/home/JourneyProducts';
import { SiteAnchor } from '@/components/site/shared/SiteAnchor';
import { SiteProductIcon } from '@/components/site/shared/SiteProductIcon';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_FOCUS, SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import type { SingleProduct } from '@/lib/site/combinations';
import { HOME_PRODUCTS, type HomeProductKey, productPageHref } from '@/lib/site/home/sections';
import { cn } from '@/lib/utils';

const TINTS: Record<HomeProductKey, string> = {
    invitation: '#fff7ec',
    socialFeed: '#eff8f8',
    qr: '#f2f8f3',
    wishbook: '#fdf2f4',
};

// The four products and their prices, added up into the bundle below.
export function HomeJourney() {
    const t = useTranslations('SiteHome.journey');

    return (
        <section className={cn(SITE_WRAP, 'relative pt-8.5 max-[900px]:w-full max-[900px]:px-5 min-[901px]:pt-14 min-[901px]:text-center')}>
            <HomePackagesAnchor />
            {/* Heading */}
            <p className="mb-2 text-[12px] tracking-[.02em] uppercase min-[901px]:mb-2.5">{t('eyebrow')}</p>
            <h2 className={cn(SITE_SERIF, 'mb-2.5 text-[31px] leading-[1.1] font-normal min-[901px]:mb-3 min-[901px]:text-[clamp(32px,3.6vw,42px)]')}>
                {t.rich('heading', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
            </h2>
            <p className="mb-5.5 text-[15.5px] leading-normal text-[#444] min-[901px]:mx-auto min-[901px]:mb-7.5 min-[901px]:max-w-140 min-[901px]:text-[16px]">
                {t('intro')}
            </p>
            {/* Products */}
            <JourneyProducts items={HOME_PRODUCTS.map(({ key, product }) => ({ product, card: <JourneyProduct name={key} product={product} /> }))} />
        </section>
    );
}

function JourneyProduct({ name, product }: { name: HomeProductKey; product: SingleProduct }) {
    const t = useTranslations('SiteHome.journey');
    const href = productPageHref(name, useLocale() as Locale);
    const className =
        'grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 rounded-[16px] border border-[#f3e3d9] p-3.5 shadow-[0_8px_20px_-16px_rgba(120,60,40,.35)] min-[901px]:flex min-[901px]:flex-[1_1_0] min-[901px]:flex-col min-[901px]:px-4 min-[901px]:pt-4.5 min-[901px]:pb-4';
    const style = { background: `linear-gradient(180deg,${TINTS[name]},#fff 65%)` };
    const content = (
        <>
            <SiteProductIcon className="row-span-3 size-10 rounded-[12px] min-[901px]:size-10.5 [&>svg]:size-5" product={name} />
            <h3 className={cn(SITE_SERIF, 'text-[18px] leading-[1.2] font-bold min-[901px]:mt-3')}>{t(`products.${name}.name`)}</h3>
            <p className="mt-0.75 text-[14.5px] leading-[1.45] text-[#444] min-[901px]:mt-1.5 min-[901px]:flex-1 min-[901px]:text-[14px]">
                {t(`products.${name}.text`)}
            </p>
            <JourneyPrice from={t.raw('from') as string} product={product} />
        </>
    );

    return href ? (
        <SiteAnchor
            className={cn(className, SITE_FOCUS)}
            href={href}
            style={style}
            {...landingClickAttributes({ event: 'nav', placement: 'stories', target: name })}
        >
            {content}
        </SiteAnchor>
    ) : (
        <div className={className} style={style}>
            {content}
        </div>
    );
}
