'use client';

import { NewsletterSubscribeForm } from '@/components/newsletter/NewsletterSubscribeForm';
import { useAppNewsletterConfig } from '@/hooks/useAppConfig';

// The whole block, heading included, disappears while the newsletter is switched off.
export function SiteNewsletter({ heading, headingClassName }: { heading: string; headingClassName: string }) {
    const config = useAppNewsletterConfig();
    if (!config) return null;

    return (
        <div className="mt-6 max-w-90">
            <p className={headingClassName}>{heading}</p>
            <NewsletterSubscribeForm config={config} tone="light" />
        </div>
    );
}
