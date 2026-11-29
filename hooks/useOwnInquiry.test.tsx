import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { eventKeys } from '@/hooks/useEvent';
import { useOwnInquiry } from '@/hooks/useOwnInquiry';
import { vendorKeys } from '@/hooks/useVendors';
import type { EventDetailResponseDto, GuestOwnInquiryDto, VendorRowDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

const get = vi.hoisted(() => vi.fn());
const del = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/api/client')>()),
    api: { get, del },
}));

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
    return (
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
                {children}
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}

const mine: GuestOwnInquiryDto = {
    eventDate: '2027-06-12',
    phone: null,
    email: 'maria@example.com',
    note: 'Summer wedding',
    sentAt: '2026-11-23T10:00:00Z',
};
const SENT = { canAsk: false, sentAt: '2026-11-23T10:00:00Z' };

describe('useOwnInquiry', () => {
    beforeEach(() => {
        client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        get.mockReset();
        del.mockReset();
    });

    it('loads what the guest sent to a vendor when the sheet opens', async () => {
        get.mockResolvedValue(mine);
        const { result } = renderHook(() => useOwnInquiry('evt-1'), { wrapper });

        act(() => result.current.openForVendor('v1', 'Lens & Light'));

        await waitFor(() => expect(result.current.inquiry).toEqual(mine));
        expect(get).toHaveBeenCalledWith('/api/events/evt-1/vendors/v1/inquiries/mine');
        expect(result.current.target).toEqual({ kind: 'vendor', vendorId: 'v1', name: 'Lens & Light' });
    });

    it('asks before withdrawing, and keeping it changes nothing', async () => {
        get.mockResolvedValue(mine);
        const { result } = renderHook(() => useOwnInquiry('evt-1'), { wrapper });
        act(() => result.current.openForCard('Lens & Light'));

        act(() => result.current.askToWithdraw());
        expect(result.current.confirming).toBe(true);
        act(() => result.current.keep());

        expect(result.current.confirming).toBe(false);
        expect(del).not.toHaveBeenCalled();
    });

    it('withdrawing from a vendor row reopens its ask and closes the sheet', async () => {
        get.mockResolvedValue(mine);
        del.mockResolvedValue(undefined);
        client.setQueryData<VendorRowDto[]>(vendorKeys.list('evt-1'), [{ id: 'v1', inquiry: SENT } as VendorRowDto]);
        const { result } = renderHook(() => useOwnInquiry('evt-1'), { wrapper });
        act(() => result.current.openForVendor('v1', 'Lens & Light'));
        act(() => result.current.askToWithdraw());

        await act(() => result.current.withdraw());

        expect(del).toHaveBeenCalledWith('/api/events/evt-1/vendors/v1/inquiries/mine');
        expect(client.getQueryData<VendorRowDto[]>(vendorKeys.list('evt-1'))?.[0].inquiry).toEqual({ canAsk: true, sentAt: null });
        expect(result.current.target).toBeNull();
    });

    it('withdrawing from the feed card reopens the card ask', async () => {
        get.mockResolvedValue(mine);
        del.mockResolvedValue(undefined);
        client.setQueryData(eventKeys.detail('evt-1'), { partnerBranding: { inquiry: SENT } } as EventDetailResponseDto);
        const { result } = renderHook(() => useOwnInquiry('evt-1'), { wrapper });
        act(() => result.current.openForCard('Lens & Light'));
        act(() => result.current.askToWithdraw());

        await act(() => result.current.withdraw());

        expect(del).toHaveBeenCalledWith('/api/events/evt-1/partner-branding/inquiries/mine');
        expect(client.getQueryData<EventDetailResponseDto>(eventKeys.detail('evt-1'))?.partnerBranding?.inquiry).toEqual({
            canAsk: true,
            sentAt: null,
        });
    });

    it('keeps the sheet open with an error when withdrawing fails', async () => {
        get.mockResolvedValue(mine);
        del.mockRejectedValue(new Error('offline'));
        const { result } = renderHook(() => useOwnInquiry('evt-1'), { wrapper });
        act(() => result.current.openForVendor('v1', 'Lens & Light'));
        act(() => result.current.askToWithdraw());

        await act(() => result.current.withdraw());

        expect(result.current.target).not.toBeNull();
        expect(result.current.confirming).toBe(false);
        expect(result.current.withdrawError).toBeTruthy();
    });
});
