import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { ProvisionEventForm } from '@/components/admin/ProvisionEventForm';
import { ProvisionEventReview } from '@/components/admin/ProvisionEventReview';
import type { ProvisionEventForm as ProvisionEventFormState } from '@/hooks/useProvisionEventForm';
import messages from '@/messages/en.json';

vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: undefined }) }));

// What the two screens read of the form, on one plan.
function formOn(moduleKeys: string[], fields: Partial<ProvisionEventFormState>): ProvisionEventFormState {
    return {
        eventTypes: [],
        eligiblePlans: [],
        selectedEventType: 'WEDDING',
        selectedPlan: eventPlanFixture({ moduleKeys, maxMembers: 80 }),
        planTierCode: 'CLASSIC',
        plansQuery: { isLoading: false },
        duration: { options: [], optionId: '', selectedOption: null, handleChange: vi.fn() },
        vendorSettings: { isSupported: false, changes: [] },
        title: 'Maria & Nikos',
        subtitle: '',
        description: '',
        startAt: '',
        endAt: '',
        timezone: 'Europe/Athens',
        timezoneOptions: ['Europe/Athens'],
        locationName: '',
        locationAddress: '',
        mapsUrl: '',
        visibility: 'PRIVATE',
        fieldError: () => undefined,
        ...fields,
    } as unknown as ProvisionEventFormState;
}

function show(screenElement: React.ReactNode) {
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            {screenElement}
        </NextIntlClientProvider>,
    );
}

const field = (label: RegExp) => screen.getByLabelText(label);

afterEach(cleanup);

describe('ProvisionEventForm', () => {
    it('asks for the date and the place on a plan that needs them', () => {
        show(<ProvisionEventForm form={formOn(['posts'], { isStartRequired: true, isVenueRequired: true })} />);
        for (const label of [/^Ceremony date/, /^Ceremony location/, /^Address/]) expect(field(label)).toBeRequired();
        expect(screen.getByText('80 members')).toBeInTheDocument();
    });

    it('leaves the member limit out and marks both optional on a plan that needs neither', () => {
        show(<ProvisionEventForm form={formOn(['gallery'], { isStartRequired: false, isVenueRequired: false })} />);
        for (const label of [/^Ceremony date\s*\(optional\)/, /^Ceremony location\s*\(optional\)/, /^Address\s*\(optional\)/]) {
            expect(field(label)).not.toBeRequired();
        }
        expect(screen.queryByText('80 members')).toBeNull();
        expect(screen.getByText('Unlimited storage')).toBeInTheDocument();
    });
});

describe('ProvisionEventReview', () => {
    const host = { id: 'host-1', email: 'host@example.com', firstName: null, lastName: null };

    it('shows the date only when there is one', () => {
        show(<ProvisionEventReview form={formOn(['gallery'], {})} host={host} />);
        expect(screen.queryByText('Ceremony date')).toBeNull();
        cleanup();

        show(<ProvisionEventReview form={formOn(['gallery'], { startAt: '2999-06-01T12:00' })} host={host} />);
        expect(screen.getByText('Ceremony date')).toBeInTheDocument();
    });
});
