import { cleanup, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EventScheduleVenueFields } from '@/components/event/create/EventScheduleVenueFields';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useContentLimits', () => ({ useContentLimits: () => ({}) }));
vi.mock('@/hooks/useCreateEventFieldLabels', () => ({
    useCreateEventFieldLabels: () => ({ title: 'title', startAt: 'startAt', locationName: 'locationName' }),
}));
vi.mock('@/components/event/create/EventTimezoneField', () => ({ EventTimezoneField: () => <p>time zone</p> }));
vi.mock('@/components/ui/DateTimeField', () => ({
    DateTimeField: ({ value }: { value: string }) => <input aria-label="date" value={value} readOnly />,
}));

function renderFields(props: Partial<ComponentProps<typeof EventScheduleVenueFields>> = {}) {
    render(
        <EventScheduleVenueFields
            eventType="WEDDING"
            startAt="2027-06-12T18:00"
            startAtMin="2027-01-01T00:00"
            scheduleError={null}
            onStartAtChange={vi.fn()}
            timezone="Europe/Athens"
            timezoneOptions={['Europe/Athens']}
            timezoneError={null}
            onTimezoneChange={vi.fn()}
            locationName="Hall"
            onLocationNameChange={vi.fn()}
            locationAddress="Main 1"
            onLocationAddressChange={vi.fn()}
            locationNote={<p>reception note</p>}
            mapsUrl=""
            onMapsUrlChange={vi.fn()}
            {...props}
        />,
    );
}

describe('EventScheduleVenueFields', () => {
    afterEach(cleanup);

    it('asks for the date, its time zone and the place', () => {
        renderFields();
        expect(screen.getAllByRole('textbox')).toHaveLength(4);
        expect(screen.getByText('time zone')).toBeInTheDocument();
        expect(screen.getByText('reception note')).toBeInTheDocument();
    });

    it('asks for the date and its time zone only when the plan needs no place', () => {
        renderFields({ asksVenue: false });
        expect(screen.getAllByRole('textbox')).toEqual([screen.getByLabelText('date')]);
        expect(screen.getByText('time zone')).toBeInTheDocument();
        expect(screen.queryByText('reception note')).toBeNull();
    });
});
