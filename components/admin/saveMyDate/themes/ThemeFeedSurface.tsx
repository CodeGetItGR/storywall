'use client';

import '@/components/event/feedBackdrop.css';

import type { ReactNode } from 'react';

import { ThemeFontFace } from '@/components/event/ThemeFontFace';
import { useFeedPageThemeOverride } from '@/hooks/useFeedPageTheme';
import { eventThemeStyle, themeFontScopeProps } from '@/lib/eventTheme';
import { feedBackdropClassName } from '@/lib/feedPageBackdrop';
import type { FeedPageTheme } from '@/lib/feedPageTheme';
import { pageToneProps, pageToneStyle } from '@/lib/pageTone';
import { THEME_FEED_EVENT_ID } from '@/lib/themeFeed';
import { cn } from '@/lib/utils';

// The page behind an admin's theme on the sample feed (KAN-280): what edit mode publishes for it, drawn as the event
// pages' scope draws it (EventThemeScope): the theme's colour runs behind the whole page, never a picture (KAN-327).
// page: what to draw instead, for a caller that works it out itself (the wizard's theme preview, KAN-345).
export function ThemeFeedSurface({ children, page: given }: { children: ReactNode; page?: FeedPageTheme | null }) {
    const published = useFeedPageThemeOverride(given === undefined ? THEME_FEED_EVENT_ID : null);
    const page = given === undefined ? published : given;
    const theme = page?.theme;
    const tone = page?.tone;
    const themeStyle = eventThemeStyle(theme?.backgroundColor, {
        titleColor: theme?.titleColor,
        headingFont: theme?.headingFont,
        cardColor: page?.cardColor,
        toned: tone !== undefined,
    });
    const headingFont = themeStyle ? theme?.headingFont : null;

    return (
        <div
            data-event-scope=""
            {...pageToneProps(tone)}
            {...themeFontScopeProps(headingFont)}
            className={cn('min-h-full bg-event', feedBackdropClassName(page?.backdrop ?? null))}
            style={{ ...themeStyle, ...pageToneStyle(tone) }}
        >
            <ThemeFontFace font={headingFont} />
            {/* Page */}
            {children}
        </div>
    );
}
