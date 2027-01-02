'use client';

import { useEffect, useSyncExternalStore } from 'react';

import {
    type BusinessSectionKey,
    businessSectionKeys,
    businessSectionsSnapshot,
    publishBusinessSections,
    serverBusinessSectionsSnapshot,
    subscribeBusinessSections,
} from '@/lib/businessSections';

// The business page's drawn sections, for the phone bar (KAN-320). Leaving the page takes them away.
export function usePublishBusinessSections(ready: boolean) {
    const keys = businessSectionKeys(ready);
    useEffect(() => {
        publishBusinessSections(keys);
    }, [keys]);
    useEffect(() => () => publishBusinessSections([]), []);
}

// The sections the business page draws now; none on any other page.
export function useBusinessSections(): readonly BusinessSectionKey[] {
    return useSyncExternalStore(subscribeBusinessSections, businessSectionsSnapshot, serverBusinessSectionsSnapshot);
}
