'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { type BusinessPageSection, isBusinessPageSection } from '@/lib/business';
import { replacePageUrl } from '@/lib/overlayHistory';

// Arriving from another page with ?section=… (the event page's print prices link): once the page has loaded, open that
// part and drop the param.
export function useBusinessSectionTarget(ready: boolean, onArriveAction: (section: BusinessPageSection) => void) {
    const param = useSearchParams().get('section');
    const handled = useRef(false);

    useEffect(() => {
        if (handled.current || !ready || !isBusinessPageSection(param)) return;
        handled.current = true;

        const url = new URL(window.location.href);
        url.searchParams.delete('section');
        replacePageUrl(`${url.pathname}${url.search}${url.hash}`);

        onArriveAction(param);
    }, [param, ready, onArriveAction]);
}
