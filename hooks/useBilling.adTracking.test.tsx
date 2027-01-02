import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAddonCheckout, useCheckout, useExtensionCheckout, useStorageCheckout, useUpgradeCheckout } from '@/hooks/useBilling';
import { CONSENT_COOKIE, writeConsent } from '@/lib/consent';
import { TIKTOK_CLICK_ID_COOKIE, writeTikTokClickIdCookie } from '@/lib/tiktokClickId';

const mocks = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/api/client')>()),
    api: { get: vi.fn(), post: (...args: unknown[]) => mocks.post(...args) },
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

function wrapper({ children }: { children: React.ReactNode }) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function sentBody() {
    expect(mocks.post).toHaveBeenCalledTimes(1);
    return mocks.post.mock.calls[0][1] as Record<string, unknown>;
}

const consentFields = { requestsImmediateStart: true, acknowledgesWithdrawalTerms: true, termsVersion: 'v1' };
const adTracking = { ttp: 'ttp-1', ttclid: 'E.C.P.abc' };

describe('TikTok ad tracking in checkout requests', () => {
    beforeEach(() => {
        vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', 'TT-TEST');
        mocks.post.mockReset();
        mocks.post.mockResolvedValue({});
        writeConsent({ ads: true, analytics: false });
        document.cookie = '_ttp=ttp-1; Path=/';
        writeTikTokClickIdCookie('E.C.P.abc');
    });
    afterEach(() => {
        vi.unstubAllEnvs();
        cleanup();
        document.cookie = '_ttp=; Max-Age=0; Path=/';
        document.cookie = `${TIKTOK_CLICK_ID_COOKIE}=; Max-Age=0; Path=/`;
        document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; Path=/`;
    });

    it.each([
        ['activation', () => useCheckout('event-1'), consentFields],
        ['upgrade', () => useUpgradeCheckout('event-1'), { ...consentFields, planTierCode: 'PLUS' }],
        ['storage', () => useStorageCheckout('event-1'), { ...consentFields, paidServiceCode: 'STORAGE_50' }],
        ['extension', () => useExtensionCheckout('event-1'), { ...consentFields, coverageOptionId: 'option-1' }],
        ['add-on', () => useAddonCheckout('event-1'), { ...consentFields, paidServiceCodes: ['WISHBOOK'] }],
    ] as const)('sends it with %s', async (_kind, useHook, input) => {
        const { result } = renderHook(useHook as () => { mutateAsync: (body: unknown) => Promise<unknown> }, { wrapper });

        await act(() => result.current.mutateAsync(input));

        expect(sentBody()).toMatchObject({ adTracking });
    });

    it('sends nothing without consent to advertising', async () => {
        writeConsent({ ads: false, analytics: true });
        const { result } = renderHook(() => useCheckout('event-1'), { wrapper });

        await act(() => result.current.mutateAsync(consentFields));

        expect(sentBody()).not.toHaveProperty('adTracking');
    });
});
