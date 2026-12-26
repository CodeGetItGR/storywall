'use client';

import { useTranslations } from 'next-intl';
import { type MouseEvent } from 'react';

import { CAMPAIGN_DAILY_MEASURES, type CampaignDailyMeasure } from '@/lib/campaignCompare';
import { cn } from '@/lib/utils';

// Visitors or sales for the daily chart, in the same look as SiteNoticeToneControl.
export function CampaignDailyMeasureSwitch({
    value,
    onChangeAction,
}: {
    value: CampaignDailyMeasure;
    onChangeAction: (measure: CampaignDailyMeasure) => void;
}) {
    const t = useTranslations('AdminPage.campaigns.columns');

    function handleClick(event: MouseEvent<HTMLButtonElement>) {
        onChangeAction(event.currentTarget.dataset.measure as CampaignDailyMeasure);
    }

    return (
        <div className="flex gap-1 rounded-lg bg-canvas p-1">
            {CAMPAIGN_DAILY_MEASURES.map((measure) => (
                <button
                    key={measure}
                    type="button"
                    data-measure={measure}
                    onClick={handleClick}
                    aria-pressed={value === measure}
                    className={cn(
                        'rounded-md px-3 py-1 text-[12.5px] font-bold transition-colors',
                        value === measure ? 'bg-card text-ink shadow-sm' : 'text-ink-faint hover:text-ink-muted',
                    )}
                >
                    {t(measure)}
                </button>
            ))}
        </div>
    );
}
