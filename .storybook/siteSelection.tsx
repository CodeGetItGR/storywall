import type { Decorator } from '@storybook/nextjs-vite';

import type { AppConfigResponseDto } from '@/lib/api/types';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import { siteSales } from '@/lib/site/prices';
import { SiteSelectionProvider } from '@/providers/site/SiteSelectionProvider';

declare module 'storybook/internal/csf' {
    interface Parameters {
        // The prices a public page's parts see, and the event type picked in its address ("birthday").
        site?: { config?: AppConfigResponseDto; eventType?: string };
    }
}

// Goes before withAppContext in a story's decorators.
export const withSiteSelection: Decorator = (Story, { parameters }) => (
    <SiteSelectionProvider requested={parameters.site?.eventType ?? null} sales={siteSales(parameters.site?.config ?? SITE_CONFIG)}>
        <Story />
    </SiteSelectionProvider>
);
