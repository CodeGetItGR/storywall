'use client';

import { useSiteSelection } from '@/hooks/useSiteSelection';
import type { SingleProduct } from '@/lib/site/combinations';
import { cn } from '@/lib/utils';

// from: "from {price}", for a product that costs more with more guests.
export function JourneyPrice({ from, product }: { from: string; product: SingleProduct }) {
    const price = useSiteSelection().prices.products[product];
    if (!price) return null;
    const isGold = product === 'WISHBOOK';

    return (
        <p
            className={cn(
                'mt-2 w-fit rounded-full px-2.5 py-1 text-[15px] leading-[1.2] font-bold min-[901px]:mt-3 min-[901px]:px-3 min-[901px]:py-1.25',
                isGold ? 'bg-[#fff4dc] text-[#9a6a0e]' : 'bg-[#fdeee9] text-[#c9454f]',
            )}
        >
            {price.from ? from.replace('{price}', price.label) : price.label}
        </p>
    );
}
