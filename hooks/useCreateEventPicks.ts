'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import type { PlanExtrasTotalView, PlanTickRowView } from '@/hooks/useCreateEventPlanExtras';
import type { MarketingPlanOption } from '@/hooks/useMarketingPlanOptions';
import { usePlanNameCopy } from '@/hooks/usePlanName';
import { productIcon, usePricedExtraCopy } from '@/hooks/usePricedExtraCopy';
import { EXTRA_PRODUCT, extrasOfProducts } from '@/lib/invitationExtras';
import { trialExtras } from '@/lib/invitationTrial/details';
import { picksAfterTap, priceTablePlans, productPicks } from '@/lib/productPicks';
import { guestStops, pickedPrice, productOf, productParts, type SingleProduct, soldFor } from '@/lib/site/combinations';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';
import { useCreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

export type PlanPicksView = {
    rows: PlanTickRowView<SingleProduct>[];
    // The numbers of guests to pick from; empty without Social Feed, or with one number.
    stops: number[];
    guests: number;
    total: PlanExtrasTotalView;
    onToggle: (product: SingleProduct) => void;
    onGuests: (guests: number) => void;
};

// The plan step where every price comes from a price table: the products to tick, how many guests Social Feed is for, and
// what it costs together. null while an older plan is on sale for the event type, and once the event exists. The plan
// picked is all there is to it: what is ticked is read from it, and a tap picks another plan.
export function useCreateEventPicks(options: ReadonlyMap<string, MarketingPlanOption>): PlanPicksView | null {
    const t = useTranslations('PricedExtras');
    const planNames = usePlanNameCopy();
    const copy = usePricedExtraCopy();
    const { eventPlans, selectedCode, onSelectPlanDuration, trial } = useCreateEventForm();
    const design = useCreateEventTrialContext();
    // What was ticked before Social Feed; at first, what the design being published has beside it.
    const [before, setBefore] = useState<readonly SingleProduct[]>(() => (design?.extras ?? []).map((id) => EXTRA_PRODUCT[id]));
    // A design is published on a plan with the invitation. The others are here for their own prices.
    const plansOnSale = trial?.plansOnSale ?? eventPlans;
    const sold = useMemo(() => (trial?.isLocked ? null : priceTablePlans(plansOnSale)), [plansOnSale, trial?.isLocked]);

    return useMemo(() => {
        const current = sold?.find(({ plan }) => plan.code === selectedCode);
        if (!sold || !current) return null;
        const picked = productParts(current.product);
        const { guests } = current;
        const price = pickedPrice(sold, picked, guests);
        if (!price) return null;

        const pick = (products: readonly SingleProduct[], size: number | null) => {
            const product = productOf(products);
            const next = product && soldFor(sold, product, size);
            if (next) onSelectPlanDuration(next.plan.code, next.option.id);
        };
        // A design can't be published without the invitation, and something has to stay ticked.
        const afterTap = (product: SingleProduct) => (trial && product === 'INVITATION' ? picked : picksAfterTap(picked, product, before));
        const isSame = (products: readonly SingleProduct[]) => products.join() === picked.join();

        return {
            rows: productPicks(sold, picked, guests).map(({ product, state, amountMinor, currency, from }) => ({
                id: product,
                name: planNames.product(product),
                icon: productIcon(product),
                tag: state === 'included' ? copy.tag(null, currency) : copy.price(amountMinor, currency, from),
                checked: state !== 'offered',
                isLocked: state === 'included',
                isFixed: state === 'picked' && isSame(afterTap(product)),
            })),
            stops: picked.includes('FEED') ? guestStops(sold, 'FEED') : [],
            guests: guests ?? 0,
            total: {
                label: t('total'),
                amount: copy.price(price.sold.amountMinor, price.sold.currency),
                listAmount: options.get(selectedCode)?.presentation.durations.find(({ id }) => id === current.option.id)?.listPrice ?? null,
                saving: null,
                discount: price.discountMinor > 0 ? { label: t('discount'), amount: copy.discount(price.discountMinor, price.sold.currency) } : null,
            },
            onToggle: (product) => {
                const next = afterTap(product);
                if (isSame(next)) return;
                if (next.includes('FEED') && !picked.includes('FEED')) setBefore(picked);
                pick(next, guests);
                // The design has them too, for its editor and the next time it is published: what was ticked before Social
                // Feed is kept with it. The guest book is a section of it: paid for, so guests find it.
                if (!next.includes('FEED')) design?.showGuestBook(next.includes('WISHBOOK'));
                design?.setExtras(trialExtras(extrasOfProducts(next.includes('FEED') ? [...picked, ...next] : next)));
            },
            onGuests: (size) => pick(picked, size),
        };
    }, [before, copy, design, onSelectPlanDuration, options, planNames, selectedCode, sold, t, trial]);
}
