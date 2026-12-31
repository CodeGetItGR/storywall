import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';

import type { AppConfigResponseDto } from '@/lib/api/types';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import { siteSales } from '@/lib/site/prices';
import { SiteSelectionProvider } from '@/providers/site/SiteSelectionProvider';

type TestSiteSelectionProps = {
    children: ReactNode;
    config?: AppConfigResponseDto;
    // As it stands in the address: "birthday".
    eventType?: string | null;
};

// What SitePageFrame gives the parts of a public page.
export function TestSiteSelection({ children, config = SITE_CONFIG, eventType = null }: TestSiteSelectionProps) {
    const [client] = useState(() => new QueryClient());
    return (
        <QueryClientProvider client={client}>
            <SiteSelectionProvider requested={eventType} sales={siteSales(config)}>
                {children}
            </SiteSelectionProvider>
        </QueryClientProvider>
    );
}
