'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { adminKeys, useAdminCollaborators, useAdminDiscountCodes, useAdminPaidServices, useCollaboratorCodes } from '@/hooks/useAdmin';
import type { OldPlansOnlyDto, PriceTableResponseDto } from '@/lib/api/types';

type Opened = { kind: 'code' | 'addon'; item: OldPlansOnlyDto };

// Opens a code or add-on of the banner in its own drawer. The records are read when there is something to open.
export function useOldPlansOnlyEditor(table: PriceTableResponseDto) {
    const queryClient = useQueryClient();
    const [opened, setOpened] = useState<Opened | null>(null);
    const [isOpen, setIsOpen] = useState(false);

    const partnerId = opened?.kind === 'code' ? opened.item.collaboratorId : null;
    const codes = useAdminDiscountCodes({ enabled: opened?.kind === 'code' && !partnerId });
    const partners = useAdminCollaborators({ enabled: Boolean(partnerId) });
    const partnerCodes = useCollaboratorCodes(partnerId);
    const services = useAdminPaidServices(undefined, true, { enabled: opened?.kind === 'addon' });

    const openCode = useCallback((item: OldPlansOnlyDto) => {
        setOpened({ kind: 'code', item });
        setIsOpen(true);
    }, []);
    const openAddon = useCallback((item: OldPlansOnlyDto) => {
        setOpened({ kind: 'addon', item });
        setIsOpen(true);
    }, []);
    const close = useCallback(() => {
        setIsOpen(false);
        void queryClient.invalidateQueries({ queryKey: adminKeys.priceTable(table.eventType) });
    }, [queryClient, table.eventType]);

    const id = opened?.item.id;
    return {
        isOpen,
        openCode,
        openAddon,
        close,
        code: opened?.kind === 'code' && !partnerId ? (codes.data?.find((code) => code.id === id) ?? null) : null,
        partner: partnerId ? (partners.data?.find((partner) => partner.id === partnerId) ?? null) : null,
        partnerCode: partnerId ? (partnerCodes.data?.find((code) => code.id === id) ?? null) : null,
        addon: opened?.kind === 'addon' ? (services.data?.find((service) => service.id === id) ?? null) : null,
        addons: services.data ?? [],
        // Why the one asked for couldn't be opened.
        error: codes.error ?? partners.error ?? partnerCodes.error ?? services.error,
    };
}
