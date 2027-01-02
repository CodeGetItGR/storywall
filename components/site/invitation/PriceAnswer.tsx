'use client';

import { useSiteSelection } from '@/hooks/useSiteSelection';
import { siteFaqAnswer } from '@/lib/site/faq';

// An answer that quotes the invitation's price, for the picked event type. from: "From {amount}".
export function PriceAnswer({ answer, from }: { answer: string; from: string }) {
    const price = useSiteSelection().prices.products.INVITATION;
    return siteFaqAnswer(answer, price ? (price.from ? from.replace('{amount}', price.label) : price.label) : null);
}
