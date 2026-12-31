import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { usePlanNameCopy } from '@/hooks/usePlanName';
import type { Locale } from '@/i18n/config';
import type { PricedExtraId } from '@/lib/invitationExtras';
import { formatLandingAmount } from '@/lib/landingPricing';
import type { SiteProduct } from '@/lib/site/products';

const PRODUCT: Record<PricedExtraId, SiteProduct> = { qr: 'QR', wishbook: 'WISHBOOK', socialFeed: 'FEED' };

const ICON: Record<PricedExtraId, string> = {
    qr: '/icons/modules/gallery.svg',
    wishbook: '/icons/modules/wishbook.svg',
    socialFeed: '/icons/modules/social_feed.svg',
};

export const pricedExtraIcon = (id: PricedExtraId) => ICON[id];

// The words of the extras that cost more, the same wherever they are offered.
export function usePricedExtraCopy() {
    const t = useTranslations('PricedExtras');
    const locale = useLocale() as Locale;
    const planNames = usePlanNameCopy();
    return useMemo(
        () => ({
            heading: t('heading'),
            name: (id: PricedExtraId) => planNames.product(PRODUCT[id]),
            // "+49€", or "Included" without an amount.
            tag: (amountMinor: number | null, currency: string) =>
                amountMinor === null ? t('included') : `+${formatLandingAmount(amountMinor, currency, locale)}`,
            saving: (amountMinor: number, currency: string) => t('saving', { amount: formatLandingAmount(amountMinor, currency, locale) }),
        }),
        [locale, planNames, t],
    );
}
