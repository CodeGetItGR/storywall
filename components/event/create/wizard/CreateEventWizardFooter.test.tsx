import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CreateEventWizardFooter } from '@/components/event/create/wizard/CreateEventWizardFooter';

const form = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock('next-intl', () => ({
    useLocale: () => 'en',
    useTranslations: (ns: string) => (key: string, values?: Record<string, unknown>) =>
        values ? `${ns}.${key}:${Object.values(values).join(',')}` : `${ns}.${key}`,
}));
vi.mock('@/providers/createEvent/CreateEventFormContext', () => ({ useCreateEventForm: () => form.current }));
vi.mock('@/hooks/useCampaignPriceClock', () => ({ useCampaignPriceClock: () => undefined }));
vi.mock('@/lib/incident', () => ({ INCIDENT_MODE: false }));
vi.mock('@/components/event/create/EventOverviewError', () => ({ EventOverviewError: () => <p>overview error</p> }));
vi.mock('@/components/event/create/EventOverviewConsentHint', () => ({ EventOverviewConsentHint: () => <p>consent hint</p> }));
vi.mock('@/components/incident/IncidentPausedNote', () => ({ IncidentPausedNote: () => null }));

const PLAN = { code: 'STORY', name: 'STORY', priceCurrency: 'EUR', scope: 'EVENT' };

afterEach(cleanup);

describe('CreateEventWizardFooter', () => {
    it('names the type on the type step and moves to the plan', () => {
        const goToPlan = vi.fn();
        form.current = { step: 'type', selectedEventType: 'BAPTISM', canContinueType: true, goToPlan };
        render(<CreateEventWizardFooter />);
        fireEvent.click(screen.getByRole('button', { name: 'CreateEventPage.wizard.type.continue.baptism' }));
        expect(goToPlan).toHaveBeenCalled();
    });

    it('says "other" for a type without its own button', () => {
        form.current = { step: 'type', selectedEventType: 'BIRTHDAY', canContinueType: true, goToPlan: vi.fn() };
        render(<CreateEventWizardFooter />);
        expect(screen.getByRole('button')).toHaveTextContent('CreateEventPage.wizard.type.continue.other');
    });

    it('continues to details from the plan step, once a plan can be bought', () => {
        form.current = { step: 'plan', canContinuePlan: false, goToDetails: vi.fn() };
        render(<CreateEventWizardFooter />);
        expect(screen.getByRole('button', { name: 'CreateEventPage.wizard.plan.continue' })).toBeDisabled();
    });

    it('submits the details form with Continue', () => {
        form.current = { step: 'details', formId: 'create-form', canSubmitDetails: true };
        render(<CreateEventWizardFooter />);
        const button = screen.getByRole('button', { name: 'CreateEventPage.wizard.plan.continue' });
        expect(button).toHaveAttribute('type', 'submit');
        expect(button).toHaveAttribute('form', 'create-form');
    });

    it('keeps Continue on the details step tappable while fields are missing', () => {
        form.current = { step: 'details', formId: 'create-form', canSubmitDetails: false };
        render(<CreateEventWizardFooter />);
        expect(screen.getByRole('button', { name: 'CreateEventPage.wizard.plan.continue' })).toBeEnabled();
    });

    it('continues from the theme step to the next step shown', () => {
        const goToNextStep = vi.fn();
        form.current = { step: 'theme', goToNextStep };
        render(<CreateEventWizardFooter />);
        fireEvent.click(screen.getByRole('button', { name: 'CreateEventPage.wizard.plan.continue' }));
        expect(goToNextStep).toHaveBeenCalled();
    });

    it('has no footer button on the account step', () => {
        form.current = { step: 'account' };
        render(<CreateEventWizardFooter />);
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    describe('designing first', () => {
        const review = (over: Record<string, unknown>) => {
            form.current = {
                step: 'overview',
                formId: 'create-form',
                eventPlans: [PLAN],
                selectedPlan: PLAN,
                selectedOption: { id: 'o6', months: 6, priceAmountMinor: 9900 },
                isSubmitPending: false,
                isEmailVerified: true,
                consentSatisfied: false,
                canDesignFirst: true,
                designFirst: vi.fn(),
                ...over,
            };
            render(<CreateEventWizardFooter />);
        };
        const designFirst = () => screen.queryByRole('button', { name: 'CreateEventPage.wizard.review.designFirst' });

        it('is a second button that works while paying still waits for the consent boxes', () => {
            review({});
            expect(screen.getByRole('button', { name: /review.pay/ })).toBeDisabled();
            expect(designFirst()).toBeEnabled();
            expect(designFirst()).toHaveAttribute('type', 'button');
            fireEvent.click(designFirst()!);
            expect(form.current.designFirst).toHaveBeenCalledTimes(1);
        });

        it('waits while the event is being created', () => {
            review({ isSubmitPending: true });
            expect(designFirst()).toBeDisabled();
        });

        it('is left out when it is not offered', () => {
            review({ canDesignFirst: false });
            expect(designFirst()).toBeNull();
        });
    });

    it('says Pay with the amount due on review, with the notes above it', () => {
        form.current = {
            step: 'overview',
            formId: 'create-form',
            eventPlans: [PLAN],
            selectedPlan: PLAN,
            selectedOption: { id: 'o6', months: 6, priceAmountMinor: 9900 },
            checkoutCodePreview: { payableAmountMinor: 0, currency: 'EUR' },
            isSubmitPending: false,
            isEmailVerified: true,
            consentSatisfied: true,
        };
        render(<CreateEventWizardFooter />);
        const button = screen.getByRole('button', { name: /CreateEventPage.wizard.review.pay:.*0\.00/ });
        expect(button).toHaveAttribute('type', 'submit');
        expect(button).toBeEnabled();
        expect(screen.getByText('consent hint')).toBeInTheDocument();
    });

    // KAN-205: a run resumed on the review showed "Pay 0.00" until the plans loaded.
    it('shows a loading button, never Pay 0.00, while the plans load', () => {
        form.current = {
            step: 'overview',
            formId: 'create-form',
            eventPlans: [],
            selectedPlan: undefined,
            selectedOption: null,
            checkoutCodePreview: null,
            isSubmitPending: false,
            isEmailVerified: true,
            consentSatisfied: true,
        };
        render(<CreateEventWizardFooter />);
        const button = screen.getByRole('button', { name: 'Common.loading' });
        expect(button).toBeDisabled();
        expect(screen.queryByText(/0\.00/)).not.toBeInTheDocument();
        expect(screen.getByText('consent hint')).toBeInTheDocument();
    });

    it('waits for the consent boxes before paying', () => {
        form.current = {
            step: 'overview',
            formId: 'create-form',
            eventPlans: [PLAN],
            selectedPlan: PLAN,
            selectedOption: { id: 'o6', months: 6, priceAmountMinor: 9900 },
            checkoutCodePreview: null,
            isSubmitPending: false,
            isEmailVerified: true,
            consentSatisfied: false,
        };
        render(<CreateEventWizardFooter />);
        expect(screen.getByRole('button', { name: /CreateEventPage.wizard.review.pay/ })).toBeDisabled();
    });
});
