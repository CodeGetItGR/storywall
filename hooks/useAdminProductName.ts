'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import type { PriceTableProduct } from '@/lib/api/types';

// What the console calls a product or package: "Social Feed, up to 100 guests".
export function useAdminProductName() {
    const t = useTranslations('AdminPage.eventTypesPage.products');
    const tPlans = useTranslations('PlanNames');

    return useCallback(
        (product: PriceTableProduct, guests: number | null = null) =>
            guests === null ? t(product) : tPlans('sized', { product: t(product), count: guests }),
        [t, tPlans],
    );
}
