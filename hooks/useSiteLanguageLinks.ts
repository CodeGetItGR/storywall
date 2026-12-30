'use client';

import { type MouseEvent, useCallback } from 'react';

import { usePublicLanguageSwitch } from '@/hooks/usePublicLanguageSwitch';
import type { Locale } from '@/i18n/config';
import { trackLandingLanguage } from '@/lib/landingTracking';

// Counts a click on the other language, then switches in place. A click that asks for a new tab or window stays the
// browser's.
export function useSiteLanguageLinks() {
    const { isPending, switchTo } = usePublicLanguageSwitch();

    const handleClick = useCallback(
        (event: MouseEvent<HTMLAnchorElement>) => {
            const link = event.currentTarget;
            const next = link.dataset.locale as Locale;
            trackLandingLanguage(next);
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            switchTo(next, link.getAttribute('href') ?? '/');
        },
        [switchTo],
    );

    return { handleClick, isPending };
}
