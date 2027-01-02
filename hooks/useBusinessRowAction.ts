'use client';

import { useCallback } from 'react';

import type { BusinessService, BusinessServiceRow } from '@/lib/business';

// What a tap on a service row does: open that service's sheet, or "Become a partner" for a partner perk.
export function useBusinessRowAction(openService: (service: BusinessService) => void, openBecomePartner: () => void) {
    return useCallback(
        (row: BusinessServiceRow) => {
            if ('comingSoon' in row) return;
            if (row.opens === 'sheet') openService(row.key);
            else if (row.opens === 'becomePartner') openBecomePartner();
        },
        [openService, openBecomePartner],
    );
}
