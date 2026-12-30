import { useLocale, useTranslations } from 'next-intl';

import { HomePackagesAnchor } from '@/components/site/home/HomePackagesAnchor';
import { SiteProductIcon } from '@/components/site/shared/SiteProductIcon';
import { SiteGradient } from '@/components/site/shared/SiteSectionHead';
import { SITE_FOCUS, SITE_SERIF, SITE_WRAP } from '@/components/site/shared/siteStyles';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import { type HomeProductKey, homeProducts, productPageHref, showsBundle } from '@/lib/site/home/sections';
import type { SitePackages } from '@/lib/site/packages';
import type { SitePrice, SitePrices } from '@/lib/site/prices';
import { cn } from '@/lib/utils';

const TINTS: Record<HomeProductKey, string> = {
    invitation: '#fff7ec',
    socialFeed: '#eff8f8',
    qr: '#f2f8f3',
    wishbook: '#fdf2f4',
};

const SIGN = 'z-1 grid size-8.5 place-items-center justify-self-center rounded-full leading-none text-white shadow-[0_0_0_5px_#fff]';

// The four products and their prices, added up into the bundle below.
export function HomeJourney({ packages, prices }: { packages: SitePackages; prices: SitePrices }) {
    const t = useTranslations('SiteHome.journey');

    return (
        <section className={cn(SITE_WRAP, 'relative pt-8.5 max-[900px]:w-full max-[900px]:px-5 min-[901px]:pt-14 min-[901px]:text-center')}>
            <HomePackagesAnchor packages={packages} />
            {/* Heading */}
            <p className="mb-2 text-[12px] tracking-[.02em] uppercase min-[901px]:mb-2.5">{t('eyebrow')}</p>
            <h2 className={cn(SITE_SERIF, 'mb-2.5 text-[31px] leading-[1.1] font-normal min-[901px]:mb-3 min-[901px]:text-[clamp(32px,3.6vw,42px)]')}>
                {t.rich('heading', { g: (chunks) => <SiteGradient>{chunks}</SiteGradient> })}
            </h2>
            <p className="mb-5.5 text-[15.5px] leading-normal text-[#444] min-[901px]:mx-auto min-[901px]:mb-7.5 min-[901px]:max-w-140 min-[901px]:text-[16px]">
                {t('intro')}
            </p>
            {/* Products */}
            <ul className="flex flex-col text-left min-[901px]:flex-row min-[901px]:items-stretch">
                {homeProducts(prices).map(({ key, price }, index) => (
                    <li className="contents" key={key}>
                        {index > 0 && (
                            <span
                                aria-hidden="true"
                                className={cn(
                                    SIGN,
                                    'mx-auto shrink-0 bg-[linear-gradient(135deg,#f26c6e,#ffb347)] text-[24px] max-[900px]:-my-2.5 min-[901px]:-mx-2.5 min-[901px]:self-center',
                                )}
                            >
                                +
                            </span>
                        )}
                        <JourneyProduct price={price} product={key} />
                    </li>
                ))}
            </ul>
            {showsBundle(prices) && (
                <span
                    aria-hidden="true"
                    className={cn(
                        SIGN,
                        'relative z-2 mx-auto mt-2.5 -mb-4.25 bg-[linear-gradient(135deg,#14b8a6,#5eead4)] text-[24px] min-[901px]:mt-3.5',
                    )}
                >
                    =
                </span>
            )}
        </section>
    );
}

function JourneyProduct({ price, product }: { price: SitePrice | null; product: HomeProductKey }) {
    const t = useTranslations('SiteHome.journey');
    const href = productPageHref(product, useLocale() as Locale);
    const isGold = product === 'wishbook';
    const className =
        'grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 rounded-[16px] border border-[#f3e3d9] p-3.5 shadow-[0_8px_20px_-16px_rgba(120,60,40,.35)] min-[901px]:flex min-[901px]:flex-[1_1_0] min-[901px]:flex-col min-[901px]:px-4 min-[901px]:pt-4.5 min-[901px]:pb-4';
    const style = { background: `linear-gradient(180deg,${TINTS[product]},#fff 65%)` };
    const content = (
        <>
            <SiteProductIcon className="row-span-3 size-10 rounded-[12px] min-[901px]:size-10.5 [&>svg]:size-5" product={product} />
            <h3 className={cn(SITE_SERIF, 'text-[18px] leading-[1.2] font-bold min-[901px]:mt-3')}>{t(`products.${product}.name`)}</h3>
            <p className="mt-0.75 text-[14.5px] leading-[1.45] text-[#444] min-[901px]:mt-1.5 min-[901px]:flex-1 min-[901px]:text-[14px]">
                {t(`products.${product}.text`)}
            </p>
            {price && (
                <p
                    className={cn(
                        'mt-2 w-fit rounded-full px-2.5 py-1 text-[15px] leading-[1.2] font-bold min-[901px]:mt-3 min-[901px]:px-3 min-[901px]:py-1.25',
                        isGold ? 'bg-[#fff4dc] text-[#9a6a0e]' : 'bg-[#fdeee9] text-[#c9454f]',
                    )}
                >
                    {price.from ? t('from', { price: price.label }) : price.label}
                </p>
            )}
        </>
    );

    return href ? (
        <a
            className={cn(className, SITE_FOCUS)}
            href={href}
            style={style}
            {...landingClickAttributes({ event: 'nav', placement: 'stories', target: product })}
        >
            {content}
        </a>
    ) : (
        <div className={className} style={style}>
            {content}
        </div>
    );
}
