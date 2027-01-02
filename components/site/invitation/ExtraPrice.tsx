'use client';

import type { ReactNode } from 'react';

import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import { useSiteSelection } from '@/hooks/useSiteSelection';
import type { SiteAddons } from '@/lib/site/prices';
import { cn } from '@/lib/utils';

type ExtraPriceProps = {
    from: string;
    label: string;
    // The link to the product's page. Null while it isn't live.
    more: ReactNode;
    product: keyof SiteAddons;
};

// What a product adds to an invitation's price, over the link to its page. Left out when there is neither.
export function ExtraPrice({ from, label, more, product }: ExtraPriceProps) {
    const price = useSiteSelection().prices.addons[product];
    if (!price && !more) return null;

    return (
        <div className="mt-2 flex flex-col gap-4 border-t border-[rgba(20,20,20,.08)] pt-3.5">
            {price && (
                <p className="text-[14px] leading-[1.2] text-[#555]">
                    {label}
                    <span className={cn(SITE_SERIF, 'mt-0.75 block text-[14px] leading-none')}>
                        {price.from && `${from} `}
                        <b className="text-[24px] text-[#141414]">+{price.label}</b>
                    </span>
                </p>
            )}
            {more}
        </div>
    );
}
