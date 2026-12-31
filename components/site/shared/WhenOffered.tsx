'use client';

import type { ReactNode } from 'react';

import { useSiteSelection } from '@/hooks/useSiteSelection';
import type { SiteProduct } from '@/lib/site/products';

type WhenOfferedProps = {
    children: ReactNode;
    // What stays in its place, such as the spot a link points at.
    otherwise?: ReactNode;
    product: SiteProduct;
};

// A part of the page about one product. It goes while the picked event type doesn't sell that product.
export function WhenOffered({ children, otherwise = null, product }: WhenOfferedProps) {
    const { isOffered } = useSiteSelection();
    return isOffered(product) ? children : otherwise;
}
