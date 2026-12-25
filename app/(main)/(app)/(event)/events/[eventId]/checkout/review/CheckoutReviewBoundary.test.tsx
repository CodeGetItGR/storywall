import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CheckoutReviewBoundary from './CheckoutReviewBoundary';

const mocks = vi.hoisted(() => ({
    storageMutate: vi.fn(),
    navigateToCheckout: vi.fn(),
    // The plan's storage; null = unlimited.
    plan: { storageBytes: 5_000_000_000 as number | null },
}));

vi.mock('next/navigation', () => ({
    useParams: () => ({ eventId: 'event-1' }),
    useSearchParams: () => new URLSearchParams('intent=storage&code=STORAGE_5GB'),
}));

vi.mock('next-intl', () => ({
    useLocale: () => 'en',
    useTranslations: () => Object.assign((key: string) => key, { rich: (key: string) => key }),
}));

vi.mock('@/components/ui/BackButton', () => ({ BackButton: () => null }));

vi.mock('@/hooks/useApiErrorMessage', () => ({ useApiErrorMessage: () => () => 'genericError' }));

vi.mock('@/hooks/useAppConfig', () => ({
    useAppConfig: () => ({
        isLoading: false,
        error: null,
        refetch: vi.fn(),
        data: {
            planTiers: [
                { id: 'plan-basic', code: 'BASIC', name: 'Basic', scope: 'EVENT', sortOrder: 0, priceCurrency: 'EUR', storageBytes: mocks.plan.storageBytes },
            ],
            paidServices: [{ code: 'STORAGE_5GB', kind: 'STORAGE_PACK', name: '5 GB', priceAmountMinor: 500, priceCurrency: 'EUR', planTierIds: [] }],
            withdrawal: { termsVersion: '2026-09-25' },
            coverage: { minDaysAfterStart: 7 },
        },
    }),
}));

vi.mock('@/hooks/useBilling', () => {
    const idle = { isPending: false, mutateAsync: vi.fn(), reset: vi.fn() };
    return {
        useEventBilling: () => ({ isLoading: false, error: null, refetch: vi.fn(), data: { planTierCode: 'BASIC' } }),
        useUpgradeOptions: () => ({ isLoading: false, error: null, refetch: vi.fn(), data: [] }),
        useUpgradeCheckout: () => idle,
        useStorageCheckout: () => ({ ...idle, mutateAsync: mocks.storageMutate }),
        useExtensionOptions: () => ({ isLoading: false, error: null, refetch: vi.fn(), data: undefined }),
        useExtensionCheckout: () => idle,
        useEventQuote: () => ({
            isLoading: false,
            error: null,
            data: {
                kind: 'STORAGE_PACK',
                currency: 'EUR',
                buyerType: 'CONSUMER',
                coverage: { optionId: 'o', months: 12, monthsAdded: null, endsAt: null, endsAtProjected: false },
                items: [
                    {
                        code: 'STORAGE_PACK',
                        labelKey: 'billing.item.storagePack',
                        name: '5 GB',
                        listMinor: 500,
                        discountMinor: 0,
                        priceMinor: 500,
                        withdrawal: 'PRO_RATA_BY_TIME',
                        performedAt: null,
                        months: null,
                        monthsAdded: null,
                        paidServiceCode: 'STORAGE_5GB',
                        planTierCode: null,
                        storageBytes: 5368709120,
                    },
                ],
                discounts: [],
                combinedDiscountPercent: 0,
                discountCapPercent: 30,
                capApplied: false,
                listTotalMinor: 500,
                discountTotalMinor: 0,
                totalMinor: 500,
                vat: { included: true, note: 'billing.vat.included' },
                termsVersion: '2026-09-24',
                withdrawal: { available: true, windowDays: 14, windowClosesAt: null },
            },
        }),
    };
});

vi.mock('@/hooks/useEvent', () => ({
    useEvent: () => ({ isLoading: false, error: null, refetch: vi.fn(), data: { title: 'Wedding' } }),
}));

vi.mock('@/hooks/useIsPrimaryHost', () => ({ useIsPrimaryHost: () => true }));

// A consumer buyer: no business profile.
vi.mock('@/hooks/useBusinessProfile', () => ({
    useBusinessProfile: () => ({ canHaveProfile: true, isBusiness: false, isLoading: false, profile: null }),
    useCheckoutBuyer: () => ({ notice: null, legalName: '', vatNumber: '' }),
}));

vi.mock('@/hooks/useResetOnBfcacheRestore', () => ({ useResetOnBfcacheRestore: () => undefined }));

vi.mock('@/lib/billing', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/billing')>()),
    navigateToCheckout: mocks.navigateToCheckout,
}));

describe('CheckoutReviewBoundary — storage pack', () => {
    afterEach(cleanup);

    beforeEach(() => {
        vi.clearAllMocks();
        mocks.plan.storageBytes = 5_000_000_000;
        mocks.storageMutate.mockResolvedValue({ orderId: 'order-1', redirectUrl: 'https://pay.example/1' });
    });

    it('shows the quoted breakdown with each item rule, the VAT note and the withdrawal window', () => {
        render(<CheckoutReviewBoundary />);

        expect(screen.getByText('items.storagePack')).toBeInTheDocument();
        expect(screen.getByText('rules.PRO_RATA_BY_TIME')).toBeInTheDocument();
        expect(screen.getByText('vatIncluded withdrawWithin')).toBeInTheDocument();
    });

    it('asks for withdrawal consent before a storage pack can be bought', () => {
        render(<CheckoutReviewBoundary />);

        expect(screen.getByText('withdrawalTerms.storageBody')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /continueToCheckout/ })).toBeDisabled();
    });

    it('sends the consent and the current terms version with the storage checkout', async () => {
        render(<CheckoutReviewBoundary />);

        for (const checkbox of screen.getAllByRole('checkbox')) fireEvent.click(checkbox);
        fireEvent.click(screen.getByRole('button', { name: /continueToCheckout/ }));

        await waitFor(() => expect(mocks.storageMutate).toHaveBeenCalledOnce());
        expect(mocks.storageMutate).toHaveBeenCalledWith({
            paidServiceCode: 'STORAGE_5GB',
            requestsImmediateStart: true,
            acknowledgesWithdrawalTerms: true,
            termsVersion: '2026-09-25',
        });
        expect(mocks.navigateToCheckout).toHaveBeenCalledOnce();
    });

    it('sells no storage pack to a plan with unlimited storage (KAN-248)', () => {
        mocks.plan.storageBytes = null;
        render(<CheckoutReviewBoundary />);

        expect(screen.getByText('unavailable')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /continueToCheckout/ })).toBeDisabled();
    });
});
