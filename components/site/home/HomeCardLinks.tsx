import { useLocale } from 'next-intl';
import type { ReactNode } from 'react';

import { SiteButton } from '@/components/site/shared/SiteButton';
import type { Locale } from '@/i18n/config';
import { landingClickAttributes } from '@/lib/landingTracking';
import { routes } from '@/lib/routes';
import { type HomeProductKey, productPageHref } from '@/lib/site/home/sections';

// "See the demo".
export function HomeDemoButton({ children }: { children: ReactNode }) {
    return (
        <SiteButton arrow href={routes.demo} size="home" variant="primary" {...landingClickAttributes({ event: 'demo', placement: 'stories' })}>
            {children}
        </SiteButton>
    );
}

// "All about this product", for as long as its page is live.
export function HomeProductLink({ children, product }: { children: ReactNode; product: HomeProductKey }) {
    const href = productPageHref(product, useLocale() as Locale);
    if (!href) return null;
    return (
        <SiteButton
            arrow
            href={href}
            size="home"
            variant="secondary"
            {...landingClickAttributes({ event: 'nav', placement: 'stories', target: product })}
        >
            {children}
        </SiteButton>
    );
}
