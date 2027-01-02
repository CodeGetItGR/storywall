'use client';

import { NewsletterSubscribeForm } from '@/components/newsletter/NewsletterSubscribeForm';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import type { SiteSettings } from '@/lib/site/settings';

type SiteNewsletterProps = { heading: string; headingClassName: string; settings: SiteSettings | null };

// The whole block, heading included, disappears while the newsletter is switched off.
export function SiteNewsletter({ heading, headingClassName, settings }: SiteNewsletterProps) {
    const config = useSiteSettings(settings)?.newsletter;
    if (!config) return null;

    return (
        <div className="mt-6 max-w-90">
            <p className={headingClassName}>{heading}</p>
            <NewsletterSubscribeForm config={config} tone="light" />
        </div>
    );
}
