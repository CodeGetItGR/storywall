'use client';

import { type ReactNode, useRef } from 'react';

import { siteFont } from '@/components/site/shared/siteFont';
import { useLandingClickTracking } from '@/hooks/useLandingClickTracking';
import { useLandingSectionTracking } from '@/hooks/useLandingSectionTracking';
import { useManualScrollRestoration } from '@/hooks/useManualScrollRestoration';
import type { SitePageKey } from '@/lib/site/links';
import { cn } from '@/lib/utils';
import { LandingMotionProvider } from '@/providers/LandingMotionProvider';

type SiteShellProps = {
    children: ReactNode;
    footer: ReactNode;
    header: ReactNode;
    page: SitePageKey;
};

// The frame of the new public pages: font, colours, content width, click and section counting, and the pause button's
// state. Every anchor stops below the header, which stays on screen.
export function SiteShell({ children, footer, header, page }: SiteShellProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    useLandingClickTracking(rootRef);
    useLandingSectionTracking(rootRef);
    useManualScrollRestoration();

    return (
        <LandingMotionProvider>
            <div
                className={cn(
                    siteFont.className,
                    'bg-white text-base leading-[1.55] text-[#141414] [&_[id]]:scroll-mt-20',
                    page === 'home' ? '[--site-w:928px]' : '[--site-w:1048px]',
                )}
                id="top"
                ref={rootRef}
            >
                {/* Header */}
                {header}
                {/* Page */}
                <main className="overflow-x-clip">{children}</main>
                {/* Footer */}
                {footer}
            </div>
        </LandingMotionProvider>
    );
}
