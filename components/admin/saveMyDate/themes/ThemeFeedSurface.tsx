'use client';

import '@/components/event/feedBackdrop.css';

import type { ReactNode } from 'react';

import { FeedBackdropLayer } from '@/components/event/FeedBackdropLayer';
import { useFeedPageThemeOverride } from '@/hooks/useFeedPageTheme';
import { eventThemeStyle } from '@/lib/eventTheme';
import { feedBackdropClassName, feedBackdropStyle } from '@/lib/feedPageBackdrop';
import { pageToneProps, pageToneStyle } from '@/lib/pageTone';
import { THEME_FEED_EVENT_ID } from '@/lib/themeFeed';
import { cn } from '@/lib/utils';

// The page behind an admin's theme on the sample feed (KAN-280): what edit mode publishes for it, drawn as the event
// pages' scope draws it (EventThemeScope): the theme's background runs behind the whole page.
export function ThemeFeedSurface({ children }: { children: ReactNode }) {
    const page = useFeedPageThemeOverride(THEME_FEED_EVENT_ID);
    const backdrop = page?.backdrop ?? null;
    const tone = page?.tone;
    const style = {
        ...eventThemeStyle(page?.theme?.backgroundColor, { titleColor: page?.theme?.titleColor, cardColor: page?.cardColor, toned: tone !== undefined }),
        ...feedBackdropStyle(backdrop),
        ...pageToneStyle(tone),
    };

    return (
        <div data-event-scope="" {...pageToneProps(tone)} className={cn('min-h-full bg-event', feedBackdropClassName(backdrop))} style={style}>
            {/* Fixed picture: a cover theme's picture, still behind the scrolling page */}
            {backdrop?.fixed && <FeedBackdropLayer />}
            {/* Page */}
            <div className="feed-backdrop-content">{children}</div>
        </div>
    );
}
