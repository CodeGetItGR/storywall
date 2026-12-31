'use client';

import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { usePathname } from 'next/navigation';

import { usePageviewRedaction } from '@/hooks/usePageviewRedaction';
import { isTryDesignPath } from '@/lib/tryDesignAddress';
import { pageRoute, redactVitalUrl } from '@/lib/vercelInsights';

// Page views and Web Vitals for Vercel's dashboards. A client component because beforeSend is a function.
export function VercelInsights() {
    const redactPageview = usePageviewRedaction();
    const pathname = usePathname() ?? '';
    // Analytics also sends the route it works out from the router's params, which an invitation that got its address in
    // place has none of. Its own types leave these two out.
    const route = isTryDesignPath(pathname) ? pageRoute(pathname, {}) : null;

    return (
        <>
            <Analytics beforeSend={redactPageview} {...(route && { route, path: route })} />
            <SpeedInsights beforeSend={redactVitalUrl} />
        </>
    );
}
