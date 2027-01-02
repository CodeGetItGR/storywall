'use client';

import { useState } from 'react';

import type { CampaignDailyMeasure } from '@/lib/campaignCompare';

// Which measure a campaign's daily chart shows: visitors unless told otherwise.
export function useCampaignDailyMeasure(initial: CampaignDailyMeasure = 'visitors') {
    const [measure, setMeasure] = useState<CampaignDailyMeasure>(initial);
    return { measure, setMeasure };
}
