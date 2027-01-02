import { useTranslations } from 'next-intl';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteCheck } from '@/components/site/shared/SiteCheck';
import { SiteProductIcon } from '@/components/site/shared/SiteProductIcon';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { useSiteSelection } from '@/hooks/useSiteSelection';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import type { SitePrice } from '@/lib/site/prices';
import type { SiteProduct } from '@/lib/site/products';
import { cn } from '@/lib/utils';

// The products with a card, and the drawing each one shows.
export const SITE_PLAN_ICONS = {
    INVITATION: ['invitation'],
    FEED: ['socialFeed'],
    QR: ['qr'],
    WISHBOOK: ['wishbook'],
    ALL: ['invitation', 'socialFeed', 'qr', 'wishbook'],
} as const satisfies Partial<Record<SiteProduct, readonly string[]>>;
export type SitePlanProduct = keyof typeof SITE_PLAN_ICONS;

type SitePlanCardProps = {
    // What the same things cost apart, only when that is more.
    before?: string | null;
    price: SitePrice;
    product: SitePlanProduct;
};

export function SitePlanCard({ before = null, price, product }: SitePlanCardProps) {
    const t = useTranslations('SiteShared.plans');
    const isBundle = product === 'ALL';
    const icons = SITE_PLAN_ICONS[product];
    const name = t(`cards.${product}.name`);
    const { photoSpace } = useSiteSelection().prices;
    const features = [
        ...(t.raw(`cards.${product}.features`) as string[]),
        ...(product === 'FEED' ? [t('feedIncludes')] : []),
        ...(product === 'QR' && photoSpace ? [t('photoSpace', photoSpace)] : []),
    ];

    return (
        <article
            className={cn(
                'relative flex w-full flex-col rounded-[28px] px-6.5 pt-7.5 pb-6',
                isBundle
                    ? 'border-2 border-transparent shadow-[0_24px_50px_-30px_rgba(242,108,110,.55)] [background:linear-gradient(#fff,#fff)_padding-box,linear-gradient(90deg,#f26c6e,#ffc644)_border-box] min-[901px]:mt-4 min-[901px]:max-w-115'
                    : 'border border-[#f3e3d9] bg-white shadow-[0_18px_40px_-28px_rgba(120,60,40,.45)] transition-[translate,box-shadow] duration-250 hover:-translate-y-1.5 hover:shadow-[0_26px_50px_-26px_rgba(120,60,40,.5)] motion-reduce:transition-none min-[901px]:w-[calc((100%-48px)/4)]',
            )}
        >
            {/* Badge */}
            {isBundle && before && (
                <span className="absolute -top-3.25 left-1/2 -translate-x-1/2 rounded-full bg-[linear-gradient(90deg,#f26c6e,#ffc644)] px-3.5 py-1.75 text-[11.5px] leading-none font-bold whitespace-nowrap text-white uppercase">
                    {t('bestValue')}
                </span>
            )}
            {/* Product */}
            <div className="mb-4 flex gap-1.5">
                {icons.map((icon) => (
                    <SiteProductIcon
                        className={isBundle ? 'size-8.5 rounded-[10px] [&>svg]:size-4.5' : 'size-10.5 rounded-[12px] [&>svg]:size-5'}
                        key={icon}
                        product={icon}
                    />
                ))}
            </div>
            <h3 className="mb-3.5 text-[14px] leading-tight font-bold tracking-[.08em]">{name}</h3>
            {/* Price */}
            <p className={cn(SITE_SERIF, 'flex flex-wrap items-baseline gap-x-2 gap-y-1')}>
                {price.from && <span className="text-[18px] text-[#777]">{t('from')}</span>}
                <b className={cn('text-[44px] leading-none', !isBundle && 'lg:text-[32px]')}>{price.label}</b>
                {before && <s className="text-[18px] text-[#9a9a9a]">{before}</s>}
            </p>
            <p className="mt-2 mb-4 text-[12.5px] text-[#777]">{t('online')}</p>
            {/* What it includes */}
            <ul className="mb-5.5 text-[14.5px] leading-[1.35]">
                {features.map((feature) => (
                    <li className="flex items-start gap-2.5 border-t border-black/7 py-1.5 first:border-t-0" key={feature}>
                        <SiteCheck className="mt-0.5" />
                        <span>{feature}</span>
                    </li>
                ))}
            </ul>
            {/* Choose */}
            <SiteButton
                className={cn('mt-auto h-11.5 uppercase min-[901px]:h-11.5', !isBundle && 'shadow-[0_2px_10px_-4px_rgba(0,0,0,.12)]')}
                href={routes.events.new({ product })}
                size="home"
                variant={isBundle ? 'primary' : 'secondary'}
                {...landingClickAttributes({ event: 'plan', plan: product })}
            >
                {isBundle ? t('chooseAll') : t('choose')}
                {!isBundle && <span className="sr-only"> · {name}</span>}
            </SiteButton>
        </article>
    );
}
