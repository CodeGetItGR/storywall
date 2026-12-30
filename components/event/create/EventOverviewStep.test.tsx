import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EventOverviewStep } from '@/components/event/create/EventOverviewStep';

const form = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

vi.mock('next-intl', () => ({
    useLocale: () => 'en',
    useTranslations: () => Object.assign((key: string) => key, { has: () => false }),
}));
vi.mock('@/providers/createEvent/CreateEventFormContext', () => ({ useCreateEventForm: () => form.current }));
vi.mock('@/hooks/useLocalizedAppEventTypeCopy', () => ({ useLocalizedAppEventTypeCopy: () => () => ({ name: 'Wedding' }) }));
vi.mock('@/lib/planTiers', () => ({ getOptionPriceDetails: () => ({ amountMinor: 4_900, currency: 'EUR' }) }));
vi.mock('@/components/event/create/EventTitleField', () => ({ EventTitleField: () => <input aria-label="title field" /> }));
vi.mock('@/components/event/create/EventGiftFields', () => ({ EventGiftFields: () => <div>gift fields</div> }));
vi.mock('@/components/event/create/EventOverviewDiscountCode', () => ({ EventOverviewDiscountCode: () => null }));
vi.mock('@/components/checkout/WithdrawalConsentSection', () => ({ WithdrawalConsentSection: () => null }));
vi.mock('@/components/checkout/PartnerBrandingNotice', () => ({ PartnerBrandingNotice: () => null }));

function renderStep(overrides: Record<string, unknown>) {
    form.current = { ...form.current, ...overrides };
    render(<EventOverviewStep />);
}

describe('EventOverviewStep', () => {
    beforeEach(() => {
        form.current = {
            trimmedTitle: 'Our wedding',
            selectedEventType: 'WEDDING',
            eventTypes: [{ eventTypeKey: 'WEDDING' }],
            startAt: '2027-01-15T18:00',
            projectedCoverage: null,
            selectedPlan: { name: 'QR', moduleKeys: ['gallery'] },
            selectedOption: { months: 6 },
        };
    });
    afterEach(cleanup);

    it('asks for the title and gift on a plan without a details step, with no date', () => {
        renderStep({ asksDate: false, startAt: '2027-01-15T18:00' });

        expect(screen.getByRole('textbox', { name: 'title field' })).toBeTruthy();
        expect(screen.getByText('gift fields')).toBeTruthy();
        // The title has one home: its field. The typed-then-abandoned date isn't shown.
        expect(screen.queryByText('Our wedding')).toBeNull();
        expect(screen.getByText('Wedding').textContent).toBe('Wedding');
        expect(screen.queryByText('datesFixedTitle')).toBeNull();
    });

    const codePreview = { label: 'PARTNER10', combinedDiscountPercent: 10, payableAmountMinor: 4_410, currency: 'EUR' };

    it('lists what an applied code takes off', () => {
        renderStep({
            asksDate: true,
            appliedCheckoutCode: 'PARTNER10',
            checkoutCodePreview: { ...codePreview, breakdown: { discounts: [{ source: 'CODE', label: 'PARTNER10', percent: 10 }] } },
        });
        expect(screen.getByText('overview.discount')).toBeTruthy();
        expect(screen.getByText('-€4.90')).toBeTruthy();
    });

    it('lists no discount for a code the current sale beats', () => {
        renderStep({
            asksDate: true,
            appliedCheckoutCode: 'PARTNER10',
            checkoutCodePreview: {
                ...codePreview,
                combinedDiscountPercent: 30,
                payableAmountMinor: 4_900,
                breakdown: { discounts: [{ source: 'PLAN_PROMOTION', label: 'Black Friday', percent: 30, campaignId: 'c-1' }] },
            },
        });
        expect(screen.queryByText('overview.discount')).toBeNull();
        expect(screen.queryByText(/€0\.00/)).toBeNull();
        // The plan's price and the total are the same.
        expect(screen.getAllByText('€49.00')).toHaveLength(2);
    });

    // The backend keeps the code when the sale takes off just as much.
    it('lists no discount for a code that takes off as much as the current sale', () => {
        renderStep({
            asksDate: true,
            appliedCheckoutCode: 'PARTNER10',
            checkoutCodePreview: {
                ...codePreview,
                payableAmountMinor: 4_900,
                breakdown: { discounts: [{ source: 'CODE', label: 'PARTNER10', percent: 10 }] },
            },
        });
        expect(screen.queryByText('overview.discount')).toBeNull();
        expect(screen.queryByText(/€0\.00/)).toBeNull();
    });

    it('puts the title above the price', () => {
        renderStep({ asksDate: false });
        const field = screen.getByRole('textbox', { name: 'title field' });
        const pricing = screen.getByRole('heading', { name: 'overview.pricing' });
        expect(field.compareDocumentPosition(pricing) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('sums up what the details step asked on a full plan', () => {
        renderStep({ asksDate: true });

        expect(screen.queryByRole('textbox', { name: 'title field' })).toBeNull();
        expect(screen.queryByText('gift fields')).toBeNull();
        expect(screen.getByText('Our wedding')).toBeTruthy();
        expect(screen.getByText(/Wedding ·/)).toBeTruthy();
        expect(screen.getByText('datesFixedTitle')).toBeTruthy();
    });
});
