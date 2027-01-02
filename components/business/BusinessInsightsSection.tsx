'use client';

import { ChartNoAxesColumn } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { BusinessEmptyState } from '@/components/business/BusinessEmptyState';
import { BusinessTrendChart } from '@/components/business/BusinessTrendChart';
import { MetricStrip } from '@/components/ui/MetricStrip';
import { VendorMeSection } from '@/components/vendors/me/VendorMeSection';
import type { BusinessOverviewDto } from '@/lib/api/types';
import { businessHasNumbers, businessInsightKeys } from '@/lib/business';
import { formatReachCount } from '@/lib/vendorReach';

// The vendor's numbers across their events, in the reach report's sheet. Partners see every count and the monthly
// chart; others see three.
export function BusinessInsightsSection({ overview, title, icon }: { overview: BusinessOverviewDto; title: string; icon?: ReactNode }) {
    const t = useTranslations('BusinessPage.insights');
    const locale = useLocale();
    const items = businessInsightKeys(overview).map((key) => ({
        key,
        label: t(key),
        value: formatReachCount(locale, overview.totals[key] ?? 0),
    }));

    return (
        <VendorMeSection id="business-insights-title" title={title} icon={icon} plain>
            {businessHasNumbers(overview) ? (
                <>
                    {/* Counts */}
                    {/* Six counts sit in two rows of three: the main column is too narrow for one row of six. */}
                    <MetricStrip items={items} wrapLabels className={items.length === 6 ? 'sm:grid-cols-3' : undefined} />

                    {/* Trend */}
                    {overview.trend?.some((point) => point.views > 0) && <BusinessTrendChart trend={overview.trend} />}
                </>
            ) : (
                /* Empty */
                <BusinessEmptyState icon={ChartNoAxesColumn} title={t('emptyTitle')} body={t('emptyBody')} />
            )}
        </VendorMeSection>
    );
}
