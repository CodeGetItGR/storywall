import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OverviewDraftPanel } from '@/components/manage/OverviewDraftPanel';

const mocks = vi.hoisted(() => ({
    durationStartAt: undefined as string | null | undefined,
    quoteEnabled: undefined as boolean | undefined,
    asksVenue: undefined as boolean | undefined,
    returnTo: undefined as string | undefined,
    openDetails: vi.fn(),
}));

vi.mock('next-intl', () => ({
    useLocale: () => 'en',
    useTranslations: () => Object.assign((key: string) => key, { has: () => false }),
}));
vi.mock('@/hooks/useLocalizedAppEventTypeCopy', () => ({ useLocalizedAppEventTypeCopy: () => () => ({ name: 'Wedding' }) }));
vi.mock('@/hooks/useDraftDuration', () => ({
    useDraftDuration: ({ startAt }: { startAt: string | null }) => {
        mocks.durationStartAt = startAt;
        return { isSaving: false, selectedTooShort: false, tooShortOptionIds: [], selectedOptionId: 'o', changeDuration: vi.fn(), error: null };
    },
}));
vi.mock('@/hooks/useDraftActivationCheckout', () => ({
    useDraftActivationCheckout: (_id: string, { quoteEnabled, returnTo }: { quoteEnabled: boolean; returnTo?: string }) => {
        mocks.quoteEnabled = quoteEnabled;
        mocks.returnTo = returnTo;
        return {
            consent: { consentSatisfied: true },
            partnerBranding: { satisfied: true, notice: null },
            collaborationPreview: null,
            breakdown: null,
            handleCollaborationPreviewChange: vi.fn(),
            submit: vi.fn(),
            error: null,
            startPassed: false,
            isPending: false,
        };
    },
}));
vi.mock('@/hooks/useDraftStartDate', () => ({ useDraftStartDate: () => ({ open: vi.fn() }) }));
vi.mock('@/hooks/useDraftEventDetails', () => ({
    useDraftEventDetails: (_id: string, { asksVenue }: { asksVenue: boolean }) => {
        mocks.asksVenue = asksVenue;
        return { open: mocks.openDetails };
    },
}));
vi.mock('@/components/manage/DraftStartDateModal', () => ({ DraftStartDateModal: () => <div>start date modal</div> }));
vi.mock('@/components/manage/DraftEventDetailsModal', () => ({ DraftEventDetailsModal: () => <div>event details modal</div> }));
vi.mock('@/components/manage/DraftDeleteSection', () => ({ DraftDeleteSection: () => null }));
vi.mock('@/components/checkout/CollaborationCodeSection', () => ({ CollaborationCodeSection: () => null }));
vi.mock('@/components/checkout/WithdrawalConsentSection', () => ({ WithdrawalConsentSection: () => <div>consent</div> }));
vi.mock('@/components/checkout/PartnerBrandingNotice', () => ({ PartnerBrandingNotice: () => null }));
vi.mock('@/components/checkout/PriceBreakdownSummary', () => ({ PriceBreakdownSummary: () => null }));
vi.mock('@/components/DurationPicker', () => ({ DurationPicker: () => null }));

// The pay bar measures itself, which jsdom can't.
class InertResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

const OPTION = { id: 'o', months: 6, priceAmountMinor: 4_900, promoPriceAmountMinor: null };
const PLAN = { name: 'QR', priceCurrency: 'EUR', moduleKeys: ['gallery'] };

function renderPanel(props: {
    asksStartDate: boolean;
    startAt: string | null;
    asksVenue?: boolean;
    sellsAddons?: boolean;
    canPurchase?: boolean;
    designsInvitation?: boolean;
}) {
    render(
        <OverviewDraftPanel
            eventId="e1"
            eventTitle="Our wedding"
            eventType="WEDDING"
            endAt={null}
            projectedCoverage={null}
            currentPlan={PLAN as never}
            currentOption={OPTION as never}
            savedOptionId="o"
            durationOptions={[OPTION] as never}
            durationUnavailable={false}
            canPurchase
            currency="EUR"
            selectedAddons={[]}
            activationTotal={4_900}
            wishlistAvailable={false}
            cancelledCheckout={false}
            sellsAddons={false}
            asksVenue
            designsInvitation={false}
            {...props}
        />,
    );
}

describe('OverviewDraftPanel', () => {
    beforeEach(() => {
        vi.stubGlobal('ResizeObserver', InertResizeObserver);
    });
    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
    });

    it('lets a lite draft pay without a date, and has no date to move', () => {
        renderPanel({ asksStartDate: false, startAt: null });

        expect(screen.getByRole('button', { name: /draft.payAndPublish/ })).toBeTruthy();
        expect(screen.queryByText('draft.addStartDate')).toBeNull();
        expect(screen.getByText('consent')).toBeTruthy();
        expect(screen.queryByText('start date modal')).toBeNull();
        expect(screen.queryByText('datesFixedTitle')).toBeNull();
        expect(mocks.quoteEnabled).toBe(true);
    });

    it("does not limit a lite draft's durations by a date it may still hold", () => {
        renderPanel({ asksStartDate: false, startAt: '2027-06-01T10:00:00Z' });
        expect(mocks.durationStartAt).toBeNull();
    });

    it('links to the add-ons only when the plan sells some, for the main host', () => {
        renderPanel({ asksStartDate: false, startAt: null, sellsAddons: true });
        expect(screen.getByRole('link', { name: 'addons.manageTitle' })).toHaveAttribute('href', '/events/e1/settings/addons');
        cleanup();
        renderPanel({ asksStartDate: false, startAt: null, sellsAddons: true, canPurchase: false });
        expect(screen.queryByRole('link', { name: 'addons.manageTitle' })).toBeNull();
        cleanup();
        renderPanel({ asksStartDate: false, startAt: null });
        expect(screen.queryByRole('link', { name: 'addons.manageTitle' })).toBeNull();
    });

    it('leads to the invitation when it can be designed, and paying comes back to it', () => {
        renderPanel({ asksStartDate: true, startAt: '2027-06-01T10:00:00Z', designsInvitation: true });
        expect(screen.getByRole('link', { name: 'draft.designInvitation' })).toHaveAttribute('href', '/events/e1/feed');
        expect(mocks.returnTo).toBe('/events/e1/feed?view=invitation');
        cleanup();
        renderPanel({ asksStartDate: true, startAt: '2027-06-01T10:00:00Z' });
        expect(screen.queryByRole('link', { name: 'draft.designInvitation' })).toBeNull();
        expect(mocks.returnTo).toBeUndefined();
    });

    it('still asks a full draft without a date for one', () => {
        renderPanel({ asksStartDate: true, startAt: null });

        expect(screen.getByText('draft.addStartDate')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /draft.payAndPublish/ })).toBeNull();
        expect(screen.queryByText('consent')).toBeNull();
        expect(mocks.quoteEnabled).toBe(false);
    });

    it('holds Pay back on an invitation without a date, and asks for no place', () => {
        renderPanel({ asksStartDate: true, asksVenue: false, startAt: null });

        expect(screen.getByText('draft.addStartDate')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /draft.payAndPublish/ })).toBeNull();
        expect(mocks.asksVenue).toBe(false);
    });

    it('opens the date and place from the button that asks for them', () => {
        renderPanel({ asksStartDate: true, startAt: null });

        expect(screen.getByText('event details modal')).toBeTruthy();
        expect(screen.queryByText('start date modal')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: /draft.addStartDate/ }));
        expect(mocks.openDetails).toHaveBeenCalledOnce();
    });

    it('lets a full draft with a date pay, as before', () => {
        renderPanel({ asksStartDate: true, startAt: '2027-06-01T10:00:00Z' });

        expect(screen.getByRole('button', { name: /draft.payAndPublish/ })).toBeTruthy();
        expect(screen.getByText('start date modal')).toBeTruthy();
        expect(screen.queryByText('event details modal')).toBeNull();
        expect(screen.getByText('datesFixedTitle')).toBeTruthy();
        expect(mocks.durationStartAt).toBe('2027-06-01T10:00:00Z');
    });
});
