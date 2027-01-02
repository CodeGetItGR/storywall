import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { usePlanNameCopy } from '@/hooks/usePlanName';
import type { Locale } from '@/i18n/config';
import { EXTRA_PRODUCT, type PricedExtraId } from '@/lib/invitationExtras';
import { formatLandingAmount } from '@/lib/landingPricing';
import type { SingleProduct } from '@/lib/site/combinations';

const ICON: Record<SingleProduct, string> = {
    INVITATION: '/icons/sections/invitation.svg',
    FEED: '/icons/modules/social_feed.svg',
    QR: '/icons/modules/gallery.svg',
    WISHBOOK: '/icons/modules/wishbook.svg',
};

export const productIcon = (product: SingleProduct) => ICON[product];
export const pricedExtraIcon = (id: PricedExtraId) => ICON[EXTRA_PRODUCT[id]];

// The words of the extras that cost more, the same wherever they are offered.
export function usePricedExtraCopy() {
    const t = useTranslations('PricedExtras');
    const locale = useLocale() as Locale;
    const planNames = usePlanNameCopy();
    return useMemo(
        () => ({
            heading: t('heading'),
            name: (id: PricedExtraId) => planNames.product(EXTRA_PRODUCT[id]),
            // "49€", or "From 49€".
            price: (amountMinor: number, currency: string, from = false) => {
                const price = formatLandingAmount(amountMinor, currency, locale);
                return from ? t('from', { price }) : price;
            },
            // "−15€"
            discount: (amountMinor: number, currency: string) => `−${formatLandingAmount(amountMinor, currency, locale)}`,
            // "+49€", or "Included" without an amount.
            tag: (amountMinor: number | null, currency: string) =>
                amountMinor === null ? t('included') : `+${formatLandingAmount(amountMinor, currency, locale)}`,
            saving: (amountMinor: number, currency: string) => t('saving', { amount: formatLandingAmount(amountMinor, currency, locale) }),
        }),
        [locale, planNames, t],
    );
}
