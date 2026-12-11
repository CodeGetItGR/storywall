'use client';

import { useEffect, useMemo, useSyncExternalStore } from 'react';

import {
    type BusinessSectionKey,
    businessSectionKeys,
    businessSectionsSnapshot,
    publishBusinessSections,
    serverBusinessSectionsSnapshot,
    subscribeBusinessSections,
} from '@/lib/businessSections';

// The business page's drawn sections, for the phone bar's ☰ (KAN-320). Leaving the page takes them away.
export function usePublishBusinessSections({ ready, hasEventTools }: { ready: boolean; hasEventTools: boolean }) {
    const keys = useMemo(() => businessSectionKeys({ ready, hasEventTools }), [hasEventTools, ready]);
    useEffect(() => {
        publishBusinessSections(keys);
    }, [keys]);
    useEffect(() => () => publishBusinessSections([]), []);
}

// The sections the business page draws now; none on any other page.
export function useBusinessSections(): readonly BusinessSectionKey[] {
    return useSyncExternalStore(subscribeBusinessSections, businessSectionsSnapshot, serverBusinessSectionsSnapshot);
}
