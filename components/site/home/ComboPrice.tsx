'use client';

import type { ReactNode } from 'react';

import { HOME_CARD_AFTER } from '@/components/site/home/HomeCard';
import { SiteProductIcon } from '@/components/site/shared/SiteProductIcon';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { useSiteSelection } from '@/hooks/useSiteSelection';
import type { HomeProductKey } from '@/lib/site/home/sections';
import { cn } from '@/lib/utils';

const TEAL = 'bg-[linear-gradient(90deg,#0f9f8f,#2bc4b0)] text-white';

type ComboPriceProps = {
    best: string;
    // What the price is for.
    children: ReactNode;
    // "from {price}", when it costs more with more guests.
    from: string;
    products: readonly HomeProductKey[];
    // "You save {amount}".
    save: string;
};

// The price of all four together, next to what they cost apart.
export function ComboPrice({ best, children, from, products, save }: ComboPriceProps) {
    const { bundle } = useSiteSelection().prices;
    if (!bundle) return null;
    const { before, now, saving } = bundle;

    return (
        <div
            className={cn(
                HOME_CARD_AFTER,
                'relative mt-4.5 flex items-center justify-between gap-2.5 rounded-[14px] border-2 border-transparent px-3 pt-3.25 pb-2.25 shadow-[0_14px_28px_-18px_rgba(20,184,166,.6)] [background:linear-gradient(#fff,#fff)_padding-box,linear-gradient(90deg,#14b8a6,#5eead4)_border-box] min-[901px]:mt-0 min-[901px]:mb-6 min-[901px]:max-w-100 min-[901px]:gap-3 min-[901px]:px-3.5',
            )}
        >
            {before && (
                <span
                    className={cn(
                        TEAL,
                        'absolute -top-2.25 left-3 rounded-full px-2.25 py-0.75 text-[9.5px] leading-none font-bold tracking-[.03em] uppercase min-[901px]:left-3.5',
                    )}
                >
                    {best}
                </span>
            )}
            {/* What is in it */}
            <div className={cn(SITE_SERIF, 'text-[14.5px] leading-[1.2] font-bold min-[901px]:text-[15px]')}>
                <span className="mb-1 flex gap-0.75">
                    {products.map((product) => (
                        <SiteProductIcon className="size-5 [&>svg]:size-2.75" key={product} product={product} />
                    ))}
                </span>
                {children}
            </div>
            {/* Its price */}
            <div className="flex flex-col items-end gap-1 whitespace-nowrap">
                <p className="flex items-baseline gap-1.5">
                    <b className={cn(SITE_SERIF, 'text-[20px] leading-none min-[901px]:text-[22px]')}>
                        {now.from ? from.replace('{price}', now.label) : now.label}
                    </b>
                    {before && <s className="text-[12.5px] text-[#999] min-[901px]:text-[13px]">{before}</s>}
                </p>
                {saving && (
                    <p className={cn(TEAL, 'rounded-full px-2 py-0.5 text-[10.5px] leading-[1.2] font-bold')}>{save.replace('{amount}', saving)}</p>
                )}
            </div>
        </div>
    );
}
