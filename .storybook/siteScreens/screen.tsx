import type { Decorator } from '@storybook/nextjs-vite';
import type { ReactNode } from 'react';

import type { Locale } from '@/i18n/config';
import { defaultLocale } from '@/i18n/config';
import { cn } from '@/lib/utils';

import { type StoryAppContext, withAppContext } from '../appContext';

// The box scripts/site-screens/capture.ts saves. `phone`: one phone screen, the rest of the page cut off; without it, the
// whole page as one long strip the landing page scrolls.
export function SiteScreen({ phone = false, children }: { phone?: boolean; children: ReactNode }) {
    return (
        <div data-site-screen="" className={cn('bg-event', phone && 'h-svh overflow-hidden')}>
            {children}
        </div>
    );
}

export const localeOf = (globals: Record<string, unknown>) => (globals.locale as Locale | undefined) ?? defaultLocale;

// The app's context in the story's own language: `parameters.app` is the same in both.
export const withLocalizedApp =
    (app: (locale: Locale) => StoryAppContext): Decorator =>
    (Story, context) =>
        withAppContext(Story, { ...context, parameters: { ...context.parameters, app: app(localeOf(context.globals)) } });

// Marks a place in a screen that is drawn by the app itself, from the story's play function.
export function markScrollStop(element: Element | null | undefined, name: string) {
    if (!element) throw new Error(`Nothing to mark as the scroll stop ${name}`);
    element.setAttribute('data-scroll-stop', name);
}
