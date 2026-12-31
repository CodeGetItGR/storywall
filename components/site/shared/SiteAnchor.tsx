'use client';

import type { ComponentProps } from 'react';

import { useSiteSelection } from '@/hooks/useSiteSelection';

// A public page's link. To the create page and to our other public pages it carries the event type picked here.
export function SiteAnchor({ href, ...props }: ComponentProps<'a'>) {
    const { hrefFor } = useSiteSelection();
    return <a href={href && hrefFor(href)} {...props} />;
}
