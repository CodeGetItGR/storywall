'use client';

import { useLocale } from 'next-intl';
import { useMemo } from 'react';

import { useAdminTranslationUsage } from '@/hooks/useAdmin';
import type { FunnelBounds } from '@/lib/adminFunnel';
import { translationUsageView } from '@/lib/adminTranslationUsage';

// The Translations section under Module usage: same date range, no event filters (the counts carry no event).
export function useTranslationUsage(bounds: FunnelBounds) {
    const locale = useLocale();
    const { since, until, isValid } = bounds;
    const query = useAdminTranslationUsage({ since, until }, { enabled: isValid });
    const usage = isValid ? query.data : undefined;
    const view = useMemo(() => (usage ? translationUsageView(locale, usage) : undefined), [locale, usage]);

    return { view, isLoading: query.isLoading, error: query.error };
}
