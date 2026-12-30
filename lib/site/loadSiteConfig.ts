import { cache } from 'react';

import { endpoints } from '@/lib/api/endpoints';
import { serverPublicConfigGet } from '@/lib/api/serverFetch';
import type { AppConfigResponseDto } from '@/lib/api/types';

// Server only. One read per request for everything a page draws from the config. Null when the backend can't answer:
// the page renders without prices and the browser asks again.
export const loadSiteConfig = cache(async (): Promise<AppConfigResponseDto | null> => {
    try {
        return await serverPublicConfigGet<AppConfigResponseDto>(endpoints.config.get);
    } catch {
        return null;
    }
});
