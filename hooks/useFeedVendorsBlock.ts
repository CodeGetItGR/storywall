'use client';

import { useCallback, useState } from 'react';

import { useAskDates } from '@/hooks/useAskDates';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import { useVendorList } from '@/hooks/useVendorList';
import type { EventDetailResponseDto, VendorRowDto } from '@/lib/api/types';

// The feed's Vendors block (KAN-296): the event's listed vendors in type order, as on the Vendors page, and the one a
// tap opened, whose full card shows in a sheet. Its links count clicks and a partner's card asks about a date, as there.
export function useFeedVendorsBlock(event: EventDetailResponseDto) {
    const name = useModuleCopy(event.eventType)('vendors').name;
    const { vendors, isLoading, openVendor } = useVendorList(event.id);
    const ask = useAskDates(event.id);
    const { openForVendor } = ask;
    const [openId, setOpenId] = useState<string | null>(null);

    const open = useCallback((vendor: VendorRowDto) => setOpenId(vendor.id), []);
    const close = useCallback(() => setOpenId(null), []);
    // The ask sheet takes the card's place: one sheet at a time.
    const askVendor = useCallback(
        (vendor: VendorRowDto) => {
            setOpenId(null);
            openForVendor(vendor.id, vendor.businessName ?? '');
        },
        [openForVendor],
    );

    return {
        name,
        vendors,
        loading: isLoading,
        opened: vendors.find((vendor) => vendor.id === openId) ?? null,
        open,
        close,
        onOpenLink: openVendor,
        onAsk: askVendor,
        ask,
    };
}
