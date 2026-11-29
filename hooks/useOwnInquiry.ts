'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import type { AskDatesTarget } from '@/hooks/useAskDates';
import { eventKeys } from '@/hooks/useEvent';
import { vendorKeys } from '@/hooks/useVendors';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { isNotFoundError } from '@/lib/api/errors';
import type { EventDetailResponseDto, GuestOwnInquiryDto, VendorRowDto } from '@/lib/api/types';
import { markCardInquiryOpen, markVendorInquiryOpen } from '@/lib/inquiries';

function minePath(eventId: string, target: AskDatesTarget) {
    return target.kind === 'vendor'
        ? endpoints.events.vendorInquiryMine(eventId, target.vendorId)
        : endpoints.events.partnerBrandingInquiryMine(eventId);
}

// "Already sent": what the guest sent to that partner, and withdrawing it so they can ask again.
export function useOwnInquiry(eventId: string) {
    const toErrorMessage = useApiErrorMessage();
    const queryClient = useQueryClient();
    const [target, setTarget] = useState<AskDatesTarget | null>(null);
    const [confirming, setConfirming] = useState(false);
    const [withdrawError, setWithdrawError] = useState<string | null>(null);

    const mine = useQuery({
        queryKey: ['inquiries', 'mine', eventId, target?.kind, target?.kind === 'vendor' ? target.vendorId : null],
        queryFn: () => api.get<GuestOwnInquiryDto>(minePath(eventId, target!)),
        enabled: target !== null,
        retry: false,
        gcTime: 0,
    });
    const remove = useMutation({ mutationFn: (to: AskDatesTarget) => api.del(minePath(eventId, to)) });

    // exact: the event detail key is the prefix of posts, media, members and billing.
    const refreshVendors = useCallback(() => queryClient.invalidateQueries({ queryKey: vendorKeys.list(eventId) }), [eventId, queryClient]);
    const refreshEvent = useCallback(
        () => queryClient.invalidateQueries({ queryKey: eventKeys.detail(eventId), exact: true }),
        [eventId, queryClient],
    );

    const open = useCallback((next: AskDatesTarget) => {
        setTarget(next);
        setConfirming(false);
        setWithdrawError(null);
    }, []);
    const openForVendor = useCallback((vendorId: string, name: string) => open({ kind: 'vendor', vendorId, name }), [open]);
    const openForCard = useCallback((name: string) => open({ kind: 'card', name }), [open]);
    const close = useCallback(() => setTarget(null), []);
    const askToWithdraw = useCallback(() => setConfirming(true), []);
    const keep = useCallback(() => setConfirming(false), []);

    // The feed card partner is often a vendor row too, so the other surface refetches its own state.
    const markOpen = useCallback(
        (to: AskDatesTarget) => {
            if (to.kind === 'vendor') {
                queryClient.setQueryData<VendorRowDto[]>(vendorKeys.list(eventId), (rows) => markVendorInquiryOpen(rows, to.vendorId));
                void refreshEvent();
            } else {
                queryClient.setQueryData<EventDetailResponseDto>(eventKeys.detail(eventId), (event) => markCardInquiryOpen(event));
                void refreshVendors();
            }
        },
        [eventId, queryClient, refreshEvent, refreshVendors],
    );

    const withdraw = useCallback(async () => {
        if (!target) return;
        setWithdrawError(null);
        try {
            await remove.mutateAsync(target);
            markOpen(target);
            setConfirming(false);
            setTarget(null);
        } catch (error) {
            setConfirming(false);
            setWithdrawError(toErrorMessage(error));
        }
    }, [markOpen, remove, target, toErrorMessage]);

    // Nothing to show any more (withdrawn elsewhere, or the partner left): both surfaces pick up the server's state.
    const gone = target !== null && isNotFoundError(mine.error);
    useEffect(() => {
        if (!gone) return;
        void refreshVendors();
        void refreshEvent();
    }, [gone, refreshEvent, refreshVendors]);

    return {
        target,
        openForVendor,
        openForCard,
        close,
        inquiry: mine.data ?? null,
        isLoading: mine.isLoading,
        loadError: mine.error ? toErrorMessage(mine.error) : null,
        confirming,
        askToWithdraw,
        keep,
        withdraw,
        withdrawError,
        isWithdrawing: remove.isPending,
    };
}
