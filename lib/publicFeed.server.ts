import { headers } from 'next/headers';

import { getServerLocale } from '@/i18n/serverLocale';
import { endpoints } from '@/lib/api/endpoints';
import type { PublicFeedDto } from '@/lib/api/types';
import { clientIpFrom, clientIpHeaders } from '@/lib/auth/springAuth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

// Server only: the join link's public feed for the page's prefetch. The guest's address goes along, so each guest
// counts against the backend's rate limit alone. Throws on any failure: the page then fetches it in the browser.
export async function fetchPublicFeed(token: string): Promise<PublicFeedDto> {
    const [locale, requestHeaders] = await Promise.all([getServerLocale(), headers()]);
    const res = await fetch(`${API_BASE_URL}${endpoints.publicFeed.view(token)}`, {
        headers: { 'Accept-Language': locale, ...clientIpHeaders(clientIpFrom(requestHeaders)) },
        cache: 'no-store',
    });
    if (!res.ok) throw new Error(`Public feed prefetch failed with status ${res.status}`);
    return res.json() as Promise<PublicFeedDto>;
}
