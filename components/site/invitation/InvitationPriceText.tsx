'use client';

import type { ReactNode } from 'react';

import { useSiteSelection } from '@/hooks/useSiteSelection';

type InvitationPriceTextProps = {
    amountClassName: string;
    // Around the price, and only there.
    before?: ReactNode;
    className?: string;
    // The word before a price that isn't the only one.
    from: string;
};

// The invitation's price for the picked event type. Nothing until there is one.
export function InvitationPriceText({ amountClassName, before, className, from }: InvitationPriceTextProps) {
    const price = useSiteSelection().prices.products.INVITATION;
    if (!price) return null;

    return (
        <span className={className}>
            {before}
            {price.from && `${from} `}
            <b className={amountClassName}>{price.label}</b>
        </span>
    );
}
