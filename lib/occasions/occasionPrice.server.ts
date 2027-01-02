import { getTranslations } from 'next-intl/server';

import type { Locale } from '@/i18n/config';
import { endpoints } from '@/lib/api/endpoints';
import { serverPublicConfigGet } from '@/lib/api/serverFetch';
import type { AppConfigResponseDto, EventTypeConvention } from '@/lib/api/types';
import { type OccasionPriceValues, occasionPriceValues } from '@/lib/occasions/occasionPrice';
import { planNameCopy } from '@/lib/planNames';

// For metadata, which has no config in hand. The config fetch is cached (serverPublicConfigGet), so
// the page's own fetch reuses it. Config failed → no prices.
export async function loadOccasionPriceValues(eventType: EventTypeConvention, locale: Locale): Promise<OccasionPriceValues> {
    const names = planNameCopy(await getTranslations({ locale, namespace: 'PlanNames' }));
    try {
        return occasionPriceValues(await serverPublicConfigGet<AppConfigResponseDto>(endpoints.config.get), eventType, locale, names);
    } catch {
        return occasionPriceValues(null, eventType, locale, names);
    }
}
