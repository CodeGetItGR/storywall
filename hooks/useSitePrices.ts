import { useLocale } from 'next-intl';
import { useMemo } from 'react';

import { useAppConfig } from '@/hooks/useAppConfig';
import type { Locale } from '@/i18n/config';
import { type SitePrices, sitePrices } from '@/lib/site/prices';

// No prices until the config arrives.
export function useSitePrices(): SitePrices {
    const locale = useLocale() as Locale;
    const { data } = useAppConfig();
    return useMemo(() => sitePrices(data ?? null, locale), [data, locale]);
}
